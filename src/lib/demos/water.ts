import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type IUniform } from 'three';

export const MOST = 28;
/** Far bigger than the course, so it runs off every side of the picture. */
const REACH = { w: 120, h: 84 };

/** Height of the water. The shader below has the same sum, so things float where the water really is. */
export const wave = (x: number, z: number, t: number) =>
	Math.sin(x * 0.95 + z * 0.42 + Math.sin(z * 0.55) * 0.7 - t * 1.7) * 0.2 +
	Math.sin(x * -0.55 + z * 1.15 - t * 1.25) * 0.09;

const vertex = /* glsl */ `
	uniform float t;
	varying vec3 at;
	varying float high;
	float wave(vec2 p) {
		return sin(p.x * 0.95 + p.y * 0.42 + sin(p.y * 0.55) * 0.7 - t * 1.7) * 0.2
			+ sin(p.x * -0.55 + p.y * 1.15 - t * 1.25) * 0.09;
	}
	void main() {
		vec3 p = position;
		high = wave(p.xz);
		p.y += high;
		at = p;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
	}
`;

const fragment = /* glsl */ `
	uniform float t;
	uniform vec4 things[${MOST}];
	uniform int count;
	varying vec3 at;
	varying float high;

	float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
	float noise(vec2 p) {
		vec2 i = floor(p), f = fract(p);
		f = f * f * (3.0 - 2.0 * f);
		return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
	}
	/* A hard edge, one pixel soft. */
	float over(float edge, float v) { float w = fwidth(v) * 0.75 + 0.0001; return smoothstep(edge - w, edge + w, v); }

	void main() {
		vec3 deep = vec3(0.140, 0.440, 0.585);
		vec3 mid = vec3(0.235, 0.610, 0.745);
		vec3 light = vec3(0.400, 0.760, 0.860);
		vec3 white = vec3(0.965, 0.995, 1.0);
		vec3 c;


		vec2 p = at.xz;
		float wob = noise(p * 1.7 + t * 0.35);
		float lift = high + (wob - 0.5) * 0.07;
		c = mix(deep, mid, over(-0.10, lift));
		c = mix(c, light, over(0.085, lift));

		/* Crests: broken white strokes that ride along the front of each roller. */
		float phase = p.x * 0.95 + p.y * 0.42 + sin(p.y * 0.55) * 0.7 - t * 1.7;
		float crest = sin(phase - 0.35 + (wob - 0.5) * 0.7);
		float gaps = noise(vec2(p.y * 0.85 - t * 0.12, floor(phase / 6.2832 + 0.21) * 7.3));
		c = mix(c, white, over(0.93 + 0.075 * (1.0 - gaps), crest) * over(0.42, gaps));
		float second = sin(phase - 0.95 + (wob - 0.5) * 0.9);
		c = mix(c, light, over(0.975, second) * over(0.55, gaps));

		for (int i = 0; i < ${MOST}; i++) {
			if (i >= count) break;
			vec4 o = things[i];
			vec2 off = p - o.xy;
			float d = length(off);
			if (d > 3.6) continue;
			float angle = atan(off.y, off.x);
			/* Shadow, then a foam collar, then ripples going out. */
			vec2 s = (off - vec2(0.62, -0.36) * o.z) / vec2(1.32, 0.86);
			c = mix(c, deep * 0.72, (1.0 - over(o.z * 1.02, length(s))) * 0.75 * o.w);
			float edge = d - o.z - 0.17 - 0.055 * sin(angle * 7.0 + t * 2.4 + o.x);
			c = mix(c, white, (1.0 - over(0.075, abs(edge))) * o.w);
			float run = fract(t * 0.42 + o.x * 0.37);
			float ring = abs(d - o.z - 0.25 - run * 1.15 - 0.04 * sin(angle * 5.0 - t));
			c = mix(c, white, (1.0 - over(0.03 + 0.05 * (1.0 - run), ring)) * o.w * step(run, 0.86));
		}

		gl_FragColor = vec4(c, 1.0);
		#include <colorspace_fragment>
	}
`;

/** The sea. */
export class Water {
	mesh: Mesh<PlaneGeometry, ShaderMaterial>;
	private uniforms: { t: IUniform<number>; count: IUniform<number>; things: IUniform<number[]> };

	constructor() {
		this.uniforms = {
			t: { value: 0 },
			count: { value: 0 },
			things: { value: new Array<number>(MOST * 4).fill(0) }
		};
		const geometry = new PlaneGeometry(REACH.w, REACH.h, 260, 182).rotateX(-Math.PI / 2);
		this.mesh = new Mesh(
			geometry,
			new ShaderMaterial({
				vertexShader: vertex,
				fragmentShader: fragment,
				uniforms: this.uniforms
			})
		);
		this.mesh.material.userData.outlineParameters = { visible: false };
		this.mesh.frustumCulled = false;
	}

	/** Each thing in the water: position, radius, and how much of it there is (0 while it appears or sinks). */
	update(t: number, things: { at: Vector3; r: number; amount: number }[]) {
		this.uniforms.t.value = t;
		this.uniforms.count.value = Math.min(MOST, things.length);
		things.slice(0, MOST).forEach(({ at, r, amount }, i) => {
			this.uniforms.things.value.splice(i * 4, 4, at.x, at.z, r, amount);
		});
	}
}
