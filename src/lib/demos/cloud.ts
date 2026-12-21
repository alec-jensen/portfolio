/**
 * What the LiDAR sees. The scene is rendered once more from the sensor, but only its depth is kept. Every laser shot
 * looks up how far it got, which gives a point in space, and the points are drawn from just above and behind the boat.
 */
import {
	BufferAttribute,
	BufferGeometry,
	DepthTexture,
	Matrix4,
	NearestFilter,
	PerspectiveCamera,
	Points,
	Scene,
	ShaderMaterial,
	UnsignedIntType,
	Vector3,
	WebGLRenderTarget,
	type WebGLRenderer
} from 'three';
import { LIDAR_RANGE } from './course';
import { INK } from './ink';

const COLUMNS = 90;
const RINGS = 42;

const vertex = /* glsl */ `
	uniform sampler2D depth;
	uniform mat4 toWorld;
	uniform vec3 boat;
	uniform float beam;
	uniform float lit;
	uniform float range;
	uniform float t;
	uniform float dot;
	varying vec3 colour;
	varying float shine;

	vec3 ramp(float v) {
		vec3 a = vec3(1.0, 0.36, 0.25), b = vec3(1.0, 0.72, 0.18), c = vec3(0.85, 0.93, 0.32);
		vec3 d = vec3(0.27, 0.80, 0.58), e = vec3(0.35, 0.68, 0.98);
		v = clamp(v, 0.0, 1.0) * 4.0;
		return v < 1.0 ? mix(a, b, v) : v < 2.0 ? mix(b, c, v - 1.0) : v < 3.0 ? mix(c, d, v - 2.0) : mix(d, e, v - 3.0);
	}
	float far(vec2 uv) { return texture2D(depth, uv).r; }

	void main() {
		vec2 uv = position.xy;
		float z = far(uv);
		vec4 p = toWorld * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0);
		p /= p.w;
		vec2 off = p.xz - boat.xz;
		float away = length(off);
		/* Water sends little of the light back, so only things that stick out of it are bright. */
		float wave = sin(p.x * 0.95 + p.z * 0.42 + sin(p.z * 0.55) * 0.7 - t * 1.7) * 0.2
			+ sin(p.x * -0.55 + p.z * 1.15 - t * 1.25) * 0.09;
		float solid = smoothstep(0.05, 0.14, p.y - wave);
		/* and most of its shots don't come back at all. */
		if (solid < 0.5 && mod(position.z, 3.0) > 0.5) away = range * 2.0;
		if (z >= 1.0 || away > range) {
			gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
			gl_PointSize = 0.0;
			return;
		}
		/* How long ago the beam that turns above the boat went past this point. */
		float since = mod(beam - atan(off.y, off.x), 6.28319);
		float fresh = exp(-since * 3.2) * lit;
		colour = ramp(away / range) * mix(0.6, 1.0, solid) + fresh * mix(0.3, 0.55, solid);
		shine = mix(0.75, 1.0, solid) * smoothstep(range, range * 0.9, away);
		gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz, 1.0);
		gl_PointSize = (1.0 + fresh * 0.45) * dot * mix(0.72, 1.25, solid) * clamp(7.0 / gl_Position.w, 0.75, 1.15);
	}
`;

const fragment = /* glsl */ `
	varying vec3 colour;
	varying float shine;
	void main() {
		if (length(gl_PointCoord - 0.5) > 0.5) discard;
		gl_FragColor = vec4(colour * shine, 1.0);
	}
`;

export class CloudView {
	private target: WebGLRenderTarget;
	private scene = new Scene();
	private camera = new PerspectiveCamera(46, 1.6, 0.1, 60);
	private material: ShaderMaterial;
	private sensor = new PerspectiveCamera();

	constructor() {
		const depth = new DepthTexture(480, 300, UnsignedIntType);
		depth.minFilter = depth.magFilter = NearestFilter;
		this.target = new WebGLRenderTarget(480, 300, { depthTexture: depth });
		this.material = new ShaderMaterial({
			vertexShader: vertex,
			fragmentShader: fragment,
			uniforms: {
				depth: { value: depth },
				toWorld: { value: new Matrix4() },
				boat: { value: new Vector3() },
				beam: { value: 0 },
				lit: { value: 0 },
				range: { value: LIDAR_RANGE },
				t: { value: 0 },
				dot: { value: 2 }
			}
		});
		const shots = new Float32Array(COLUMNS * RINGS * 3);
		for (let i = 0; i < COLUMNS * RINGS; i++) {
			shots[i * 3] = ((i % COLUMNS) + 0.5) / COLUMNS;
			const ring = Math.floor(i / COLUMNS);
			shots[i * 3 + 1] = (ring + 0.5) / RINGS;
			shots[i * 3 + 2] = (i % COLUMNS) + ring;
		}
		const geometry = new BufferGeometry();
		geometry.setAttribute('position', new BufferAttribute(shots, 3));
		const points = new Points(geometry, this.material);
		points.frustumCulled = false;
		this.scene.add(points);
	}

	/** Takes the depth picture from where the boat's camera is, so that both views show the same things. */
	measure(renderer: WebGLRenderer, world: Scene, from: PerspectiveCamera) {
		this.sensor.copy(from, false);
		this.sensor.layers.disable(INK);
		renderer.setRenderTarget(this.target);
		renderer.clear();
		renderer.render(world, this.sensor);
		renderer.setRenderTarget(null);
	}

	/**
	 * Draws the points into the current viewport, which is `w` device pixels wide. `beam` is the bearing of the laser,
	 * or null while it is off.
	 */
	draw(
		renderer: WebGLRenderer,
		boat: Vector3,
		heading: number,
		beam: number | null,
		t: number,
		w: number
	) {
		const { uniforms } = this.material;
		const { sensor, camera } = this;
		uniforms.toWorld.value.multiplyMatrices(sensor.matrixWorld, sensor.projectionMatrixInverse);
		uniforms.boat.value.copy(boat);
		uniforms.beam.value = (beam ?? 0) % (Math.PI * 2);
		uniforms.lit.value = beam === null ? 0 : 1;
		uniforms.t.value = t;
		uniforms.dot.value = w / 150;
		// It drifts a little from side to side, which makes the depth easy to read.
		const from = heading + Math.PI + Math.sin(t * 0.5) * 0.16;
		const { x, z } = sensor.position;
		camera.position.set(x + Math.cos(from) * 2.4, 3.1, z + Math.sin(from) * 2.4);
		camera.lookAt(x + Math.cos(heading) * 3.7, 0.1, z + Math.sin(heading) * 3.7);
		renderer.render(this.scene, camera);
	}

	destroy() {
		this.target.depthTexture?.dispose();
		this.target.dispose();
		this.material.dispose();
	}
}
