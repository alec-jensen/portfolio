/**
 * The comic look. Everything that moves as one piece is merged into one mesh with painted corners, and gets a single
 * ink line around the whole of it: a slightly fatter copy, drawn only where the object itself isn't.
 */
import {
	AlwaysStencilFunc,
	BackSide,
	BufferAttribute,
	Color,
	DataTexture,
	Material,
	Mesh,
	MeshToonMaterial,
	NearestFilter,
	NotEqualStencilFunc,
	Object3D,
	RedFormat,
	ReplaceStencilOp,
	ShaderMaterial,
	Vector2,
	type BufferGeometry
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Outlines have a layer of their own, so that the LiDAR can leave them out. */
export const INK = 2;

/** Three flat tones. */
const tones = new DataTexture(new Uint8Array([120, 195, 255]), 3, 1, RedFormat);
tones.minFilter = tones.magFilter = NearestFilter;
tones.needsUpdate = true;
export const toon = (color: string) => new MeshToonMaterial({ color, gradientMap: tones });

/** The picture being drawn, and how wide the line is in it, in pixels. */
export const pen = { size: { value: new Vector2(1, 1) }, width: { value: 2.5 } };

const vertex = /* glsl */ `
	attribute vec3 soft;
	uniform vec2 size;
	uniform float width;
	void main() {
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
		vec2 out2 = (normalMatrix * soft).xy;
		out2 /= max(length(out2), 0.0001);
		/* Thinner in the distance. */
		float w = width * clamp(9.0 / gl_Position.w, 0.45, 1.0);
		if (projectionMatrix[1][1] > 2.5) w = width;
		gl_Position.xy += out2 * w * 2.0 / size * gl_Position.w;
	}
`;

const fragment = /* glsl */ `
	uniform vec3 colour;
	void main() {
		gl_FragColor = vec4(colour, 1.0);
		#include <colorspace_fragment>
	}
`;

/** Corners that share a place share a direction, or the line would tear open along hard edges. */
function soften(g: BufferGeometry) {
	if (g.getAttribute('soft')) return;
	const at = g.getAttribute('position');
	const normal = g.getAttribute('normal');
	const sums = new Map<string, number[]>();
	const keys: string[] = [];
	for (let i = 0; i < at.count; i++) {
		const key = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => Math.round(v * 2000)).join();
		keys.push(key);
		const n = [normal.getX(i), normal.getY(i), normal.getZ(i)];
		const sum = sums.get(key);
		if (sum) n.forEach((v, k) => (sum[k] += v));
		else sums.set(key, n);
	}
	const soft = new Float32Array(at.count * 3);
	keys.forEach((key, i) => {
		const sum = sums.get(key)!;
		const length = Math.hypot(...sum) || 1;
		sum.forEach((v, k) => (soft[i * 3 + k] = v / length));
	});
	g.setAttribute('soft', new BufferAttribute(soft, 3));
}

const colour = { value: new Color('#16252b') };

/** Draws one line around everything in `root`. Things with the same number (1 to 255) share a line where they meet. */
export function outline(root: Object3D, id: number, layer = INK) {
	const line = new ShaderMaterial({
		vertexShader: vertex,
		fragmentShader: fragment,
		uniforms: { ...pen, colour },
		side: BackSide,
		stencilWrite: true,
		stencilRef: id,
		stencilFunc: NotEqualStencilFunc
	});
	const meshes: Mesh[] = [];
	root.traverse((o) => o instanceof Mesh && meshes.push(o));
	for (const mesh of meshes) {
		for (const m of [mesh.material].flat() as Material[]) {
			m.stencilWrite = true;
			m.stencilRef = id;
			m.stencilFunc = AlwaysStencilFunc;
			m.stencilZPass = ReplaceStencilOp;
		}
		soften(mesh.geometry);
		const copy = new Mesh(mesh.geometry, line);
		copy.layers.set(layer);
		copy.renderOrder = 1;
		mesh.add(copy);
	}
}

/** Collects painted parts and turns them into one mesh. */
export class Parts {
	private list: BufferGeometry[] = [];

	add(shape: BufferGeometry, paint: string, x: number, y: number, z: number, tilt = 0) {
		const g = shape.index ? shape.toNonIndexed() : shape.clone();
		g.deleteAttribute('uv');
		if (tilt) g.rotateZ(tilt);
		g.translate(x, y, z);
		const c = new Color(paint);
		const count = g.getAttribute('position').count;
		const colours = new Float32Array(count * 3);
		for (let i = 0; i < count; i++) colours.set([c.r, c.g, c.b], i * 3);
		g.setAttribute('color', new BufferAttribute(colours, 3));
		this.list.push(g);
		return this;
	}

	/** Turns everything so far around the middle, and then moves it. */
	turn(angle: number, x: number, y: number, z: number) {
		for (const g of this.list) g.rotateY(angle).translate(x, y, z);
		return this;
	}

	build() {
		const material = toon('#ffffff');
		material.vertexColors = true;
		return new Mesh(mergeGeometries(this.list), material);
	}
}
