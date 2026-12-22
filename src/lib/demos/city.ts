/** The buildings, trees and everything else in the Beacon town that never moves. One unit is about as tall as a child. */
import {
	BoxGeometry,
	ConeGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	IcosahedronGeometry,
	Matrix4,
	Quaternion,
	Shape,
	SphereGeometry,
	Vector3,
	type Material,
	type Mesh,
	type MeshToonMaterial
} from 'three';
import { Parts } from './ink';

type Random = () => number;
const pick = <T>(random: Random, list: T[]) => list[Math.floor(random() * list.length)];

/** Windows are painted in this, and glow where there is power. */
export const GLASS = '#ffd75e';
/** x, z and radius of every place with signal. */
export const spots = { value: Array.from({ length: 4 }, () => new Vector3(0, 0, -1)) };

/** How dark the storm makes it, and lightning. */
export const gloom = { value: 0 };
export const flash = { value: 0 };

/** Whatever is outside of the signal loses its colour, along a sharp line. */
export function withSignal<T extends Material>(material: T, people = false): T {
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, { spots, gloom, flash });
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vec4 at4 = vec4(transformed, 1.0);
				#ifdef USE_INSTANCING
					at4 = instanceMatrix * at4;
				#endif
				vAt = (modelMatrix * at4).xyz;`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying vec3 vAt;\nuniform vec3 spots[4];\nuniform float gloom;\nuniform float flash;'
			)
			.replace(
				'#include <opaque_fragment>',
				`float inside = -100.0;
				for (int i = 0; i < 4; i++) inside = max(inside, spots[i].z - distance(vAt.xz, spots[i].xy));
				#ifdef USE_COLOR
					bool glass = vColor.r > 0.97 && vColor.g > 0.6 && vColor.b < 0.2;
					vec3 lamp = vColor.rgb;
				#else
					bool glass = false;
					vec3 lamp = vec3(0.0);
				#endif
				if (inside < 0.0) {
					float grey = dot(outgoingLight, vec3(0.3, 0.59, 0.11));
					outgoingLight = ${people ? 'mix(vec3(grey), outgoingLight, 0.72) * vec3(0.44, 0.52, 0.6)' : 'mix(vec3(grey), outgoingLight, 0.36) * vec3(0.11, 0.21, 0.285) + vec3(0.003, 0.011, 0.018)'};
					if (glass) outgoingLight = vec3(0.008, 0.03, 0.045);
				} else if (glass) outgoingLight = lamp;
				if (!glass || inside < 0.0) {
					float dull = dot(outgoingLight, vec3(0.3, 0.59, 0.11));
					outgoingLight = mix(outgoingLight, mix(vec3(dull), outgoingLight, 0.55) * vec3(0.4, 0.5, 0.6), gloom * (inside < 0.0 ? 0.35 : 1.0));
					outgoingLight += vec3(0.5, 0.58, 0.66) * flash * (0.35 + dull);
				}
				if (vAt.y < 0.2 && abs(inside) < 0.07) outgoingLight = vec3(1.0, 0.87, 0.7);
				#include <opaque_fragment>`
			);
	};
	material.customProgramCacheKey = () => (people ? 'signal-people' : 'signal');
	return material;
}

export function make(parts: Parts, shadows = true, people = false): Mesh {
	const mesh = parts.build();
	withSignal(mesh.material as MeshToonMaterial, people);
	mesh.castShadow = shadows;
	mesh.receiveShadow = true;
	return mesh;
}

/** A box that stands on `y`. */
export const box = (
	p: Parts,
	paint: string,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number
) => p.add(new BoxGeometry(w, h, d), paint, x, y + h / 2, z);
export const tube = (
	p: Parts,
	paint: string,
	x: number,
	y: number,
	z: number,
	r: number,
	h: number,
	top = r
) => p.add(new CylinderGeometry(top, r, h, 14), paint, x, y + h / 2, z);
export const ball = (
	p: Parts,
	paint: string,
	x: number,
	y: number,
	z: number,
	r: number,
	flat = 1
) => p.add(new SphereGeometry(r, 16, 12).scale(1, flat, 1), paint, x, y, z);
/** A rod between two points. */
export function rod(p: Parts, paint: string, a: Vector3, b: Vector3, r: number) {
	const along = b.clone().sub(a);
	const g = new CylinderGeometry(r, r, along.length(), 7);
	g.applyMatrix4(
		new Matrix4().compose(
			a.clone().add(b).multiplyScalar(0.5),
			new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()),
			new Vector3(1, 1, 1)
		)
	);
	p.add(g, paint, 0, 0, 0);
}

const WALLS = [
	{ wall: '#fbe6c5', trim: '#ffffff', roof: '#b9674f' },
	{ wall: '#ee7358', trim: '#ffe6cf', roof: '#8d97a0' },
	{ wall: '#ffc14f', trim: '#fff5da', roof: '#8a6552' },
	{ wall: '#8fd6ef', trim: '#ffffff', roof: '#e8eef0' },
	{ wall: '#c98563', trim: '#f7dcc4', roof: '#66767d' },
	{ wall: '#f1ece1', trim: '#ffffff', roof: '#57a08f' },
	{ wall: '#a8cf96', trim: '#f5fae6', roof: '#7e5b49' }
];
const TILES = ['#d9563f', '#8a5442', '#4f7f8d', '#c9763c'];
const DOORS = ['#d9442f', '#2f8f83', '#3f6fa8', '#8a4f33'];
const CLOTH = ['#f0503a', '#46b57a', '#ffb52e', '#4f8fd0'];
const LEAVES = [
	['#4fa35a', '#7cc672'],
	['#3f8f66', '#66b987'],
	['#f0a13a', '#ffc861']
];
const STONE = '#e9dfcd';
const DARK = '#3a4a52';
const METAL = '#d5dde0';

function windowed(
	p: Parts,
	trim: string,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	floors: number,
	random: Random
) {
	const across = Math.max(1, Math.round(w / 0.42));
	const deep = Math.max(1, Math.round(d / 0.46));
	const pane = () => (random() < 0.82 ? GLASS : '#7f97a3');
	for (let f = 0; f < floors; f++) {
		const wy = y + f * 0.46;
		for (let i = 0; i < across; i++) {
			const wx = x - w / 2 + (w / across) * (i + 0.5);
			box(p, trim, wx, wy, z + d / 2, 0.25, 0.31, 0.05);
			box(p, pane(), wx, wy + 0.045, z + d / 2, 0.17, 0.22, 0.08);
			box(p, trim, wx, wy - 0.02, z + d / 2 + 0.02, 0.29, 0.04, 0.09);
		}
		for (let i = 0; i < deep; i++)
			for (const side of [-1, 1]) {
				const wz = z - d / 2 + (d / deep) * (i + 0.5);
				box(p, trim, x + (side * w) / 2, wy, wz, 0.05, 0.31, 0.24);
				box(p, pane(), x + (side * w) / 2, wy + 0.045, wz, 0.08, 0.22, 0.16);
			}
	}
}

function roofThings(
	p: Parts,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	random: Random
) {
	const many = w > 1.5 ? 2 : 1;
	for (let i = 0; i < many; i++) {
		const cx = x - w / 2 + (w / many) * (i + 0.5);
		const cz = z + (random() - 0.5) * d * 0.25;
		const kind = random();
		if (kind < 0.35) {
			box(p, METAL, cx, y, cz, 0.42, 0.22, 0.34);
			tube(p, DARK, cx, y + 0.22, cz, 0.12, 0.03);
		} else if (kind < 0.62) {
			// A water tank on legs.
			for (const [lx, lz] of [
				[-0.13, -0.13],
				[0.13, -0.13],
				[-0.13, 0.13],
				[0.13, 0.13]
			])
				tube(p, DARK, cx + lx, y, cz + lz, 0.025, 0.16);
			tube(p, '#b57a50', cx, y + 0.16, cz, 0.23, 0.34);
			p.add(new ConeGeometry(0.28, 0.18, 14), '#66767d', cx, y + 0.59, cz);
		} else if (kind < 0.8) {
			box(p, '#c3cdd0', cx, y, cz, 0.44, 0.34, 0.4);
			box(p, DARK, cx, y, cz + 0.2, 0.17, 0.25, 0.03);
		} else {
			for (const k of [-0.17, 0.17]) box(p, '#3f6fa8', cx + k, y + 0.03, cz, 0.27, 0.05, 0.42);
		}
	}
}

/** Floors of flats, sometimes over a shop. The middle of its floor is at (x, z). */
function flats(x: number, z: number, w: number, d: number, floors: number, random: Random) {
	const p = new Parts();
	const look = pick(random, WALLS);
	const h = 0.48 + floors * 0.46;
	const y = 0.1;
	box(p, look.wall, x, y, z, w, h, d);
	windowed(p, look.trim, x, y + 0.56, z, w, d, floors, random);
	const front = z + d / 2;
	if (w > 1.1 && random() < 0.6) {
		const cloth = pick(random, CLOTH);
		box(p, GLASS, x - 0.12, y + 0.07, front, w - 0.62, 0.27, 0.06);
		box(p, DARK, x + w / 2 - 0.2, y, front, 0.2, 0.36, 0.06);
		const stripes = Math.round(w / 0.17);
		for (let i = 0; i < stripes; i++) {
			const g = new BoxGeometry(w / stripes, 0.04, 0.3).rotateX(0.5);
			p.add(
				g,
				i % 2 ? '#ffffff' : cloth,
				x - w / 2 + (w / stripes) * (i + 0.5),
				y + 0.42,
				front + 0.13
			);
		}
	} else {
		box(p, look.trim, x, y, front, 0.3, 0.42, 0.05);
		box(p, pick(random, DOORS), x, y, front + 0.01, 0.21, 0.37, 0.07);
		box(p, STONE, x, y - 0.02, front + 0.09, 0.36, 0.06, 0.16);
		for (const side of [-1, 1])
			if (w > 0.95) box(p, GLASS, x + side * (w / 4 + 0.09), y + 0.12, front, 0.2, 0.22, 0.05);
	}
	// A rim around the flat roof.
	const top = y + h;
	box(p, look.trim, x, top, z, w + 0.1, 0.07, d + 0.1);
	box(p, look.roof, x, top + 0.02, z, w - 0.08, 0.07, d - 0.08);
	for (const side of [-1, 1]) {
		box(p, look.trim, x + side * (w / 2 + 0.01), top, z, 0.08, 0.15, d + 0.1);
		box(p, look.trim, x, top, z + side * (d / 2 + 0.01), w + 0.1, 0.15, 0.08);
	}
	roofThings(p, x, top + 0.09, z, w - 0.2, d - 0.2, random);
	return p;
}

function house(x: number, z: number, w: number, d: number, random: Random) {
	const p = new Parts();
	const look = pick(random, WALLS);
	const y = 0.1;
	const h = 0.56;
	const front = z + d / 2;
	box(p, look.wall, x, y, z, w, h, d);
	const side = random() < 0.5 ? -1 : 1;
	const door = x + side * (w / 2 - 0.27);
	box(p, look.trim, door, y, front, 0.29, 0.43, 0.05);
	box(p, pick(random, DOORS), door, y, front + 0.01, 0.21, 0.38, 0.07);
	const many = Math.max(1, Math.round((w - 0.6) / 0.42));
	for (let i = 0; i < many; i++) {
		const wx = x - side * (0.24 + (w - 0.6) * ((i + 0.5) / many - 0.5) * 1);
		box(p, look.trim, wx, y + 0.14, front, 0.28, 0.29, 0.05);
		box(p, GLASS, wx, y + 0.18, front, 0.2, 0.21, 0.08);
	}
	for (const s of [-1, 1]) {
		box(p, look.trim, x + (s * w) / 2, y + 0.14, z, 0.05, 0.29, 0.28);
		box(p, GLASS, x + (s * w) / 2, y + 0.18, z, 0.08, 0.21, 0.2);
	}
	// A pointed roof along the front, with an edge that sticks out.
	const tiles = pick(random, TILES);
	const over = 0.13;
	const across = random() < 0.5;
	const [long, wide] = across ? [w, d] : [d, w];
	const gable = (grow: number, paint: string, out: number, lift: number) => {
		const s = new Shape();
		s.moveTo(-wide / 2 - over - grow, 0);
		s.lineTo(0, 0.54 + grow);
		s.lineTo(wide / 2 + over + grow, 0);
		s.closePath();
		const g = new ExtrudeGeometry(s, { depth: long + out * 2, bevelEnabled: false });
		g.translate(0, 0, -long / 2 - out);
		if (across) g.rotateY(Math.PI / 2);
		p.add(g, paint, x, y + h + lift, z);
	};
	gable(-0.08, look.wall, 0, -0.02);
	gable(0.05, tiles, over, 0.015);
	if (!across) {
		// Without this the front would be all roof.
		const s = new Shape();
		s.moveTo(-wide / 2 + 0.03, 0);
		s.lineTo(0, 0.44);
		s.lineTo(wide / 2 - 0.03, 0);
		s.closePath();
		const g = new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
		p.add(g, look.trim, x, y + h + 0.03, front + over);
		tube(p, GLASS, x, y + h + 0.1, front + over + 0.01, 0.001, 0.001);
	}
	box(p, '#b5735a', x - side * w * 0.24, y + h + 0.2, z - 0.08, 0.17, 0.52, 0.17);
	box(p, DARK, x - side * w * 0.24, y + h + 0.7, z - 0.08, 0.21, 0.05, 0.21);
	return p;
}

function tree(p: Parts, x: number, z: number, size: number, random: Random) {
	const kind = random();
	const [low, high] = LEAVES[kind < 0.55 ? 0 : kind < 0.88 ? 1 : 2];
	const y = 0.1;
	tube(p, '#9a6846', x, y, z, 0.07 * size, 0.42 * size, 0.055 * size);
	if (kind > 0.66 && kind < 0.88) {
		for (const [at, r] of [
			[0.3, 0.42],
			[0.62, 0.33],
			[0.9, 0.22]
		])
			p.add(
				new ConeGeometry(r * size, 0.52 * size, 12),
				at > 0.5 ? high : low,
				x,
				y + (at + 0.26) * size,
				z
			);
		return;
	}
	const puff = (px: number, py: number, pz: number, r: number, paint: string) =>
		p.add(new IcosahedronGeometry(r * size, 3), paint, x + px * size, y + py * size, z + pz * size);
	puff(0, 0.72, 0, 0.38, low);
	puff(-0.24, 0.58, 0.06, 0.26, low);
	puff(0.25, 0.6, -0.02, 0.27, low);
	puff(-0.07, 0.96, 0.03, 0.27, high);
	puff(0.17, 0.82, 0.14, 0.16, high);
}

const bush = (p: Parts, x: number, z: number, random: Random) => {
	const [low, high] = LEAVES[random() < 0.5 ? 0 : 1];
	ball(p, low, x - 0.1, 0.22, z, 0.17);
	ball(p, low, x + 0.12, 0.21, z + 0.02, 0.15);
	ball(p, high, x + 0.01, 0.31, z, 0.14);
};

function lamp(p: Parts, x: number, z: number, side: number) {
	const paint = '#7d929c';
	tube(p, paint, x, 0.1, z, 0.1, 0.1);
	tube(p, paint, x, 0.1, z, 0.05, 0.95, 0.042);
	box(p, paint, x + side * 0.12, 1.02, z, 0.36, 0.07, 0.1);
	box(p, GLASS, x + side * 0.22, 0.98, z, 0.2, 0.06, 0.13);
}

export function car(paint: string) {
	const p = new Parts();
	for (const [wx, wz] of [
		[-0.3, -0.21],
		[0.3, -0.21],
		[-0.3, 0.21],
		[0.3, 0.21]
	])
		p.add(new CylinderGeometry(0.11, 0.11, 0.09, 14).rotateX(Math.PI / 2), '#2c383e', wx, 0.11, wz);
	box(p, paint, 0, 0.09, 0, 0.98, 0.2, 0.46);
	box(p, '#bfe6f2', -0.06, 0.29, 0, 0.52, 0.17, 0.4);
	box(p, paint, -0.06, 0.44, 0, 0.46, 0.05, 0.4);
	for (const s of [-1, 1]) {
		box(p, '#fff6d8', 0.49, 0.17, s * 0.15, 0.03, 0.07, 0.09);
		box(p, '#c93a2a', -0.49, 0.17, s * 0.15, 0.03, 0.07, 0.09);
	}
	return p;
}

/** Two bays and an office next to them. The left bay is open and empty, for a door and a truck of its own. */
function firehouse(x: number, z: number) {
	const p = new Parts();
	const brick = '#c8402e';
	const trim = '#fff3e2';
	const [y, back, front] = [0.1, z - 1.35, z + 1.2];
	const deep = front - back;
	const mid = (back + front) / 2;
	// The bays: walls between them, a wall at the back, and a beam over the doors.
	for (const at of [-0.56, 0.53, 1.62]) box(p, brick, x + at, y, mid, 0.13, 1.42, deep);
	box(p, brick, x + 0.53, y, back, 2.2, 1.42, 0.12);
	box(p, '#55646b', x + 0.53, y - 0.03, mid, 2.1, 0.05, deep);
	box(p, brick, x + 0.53, y + 1.14, front - 0.05, 2.2, 0.62, 0.14);
	box(p, trim, x + 0.53, y + 1.1, front, 2.26, 0.07, 0.1);
	for (const at of [-0.56, 0.53, 1.62]) box(p, trim, x + at, y, front, 0.1, 1.12, 0.1);
	shutter(p, x + 1.075, y, front - 0.03);
	box(p, brick, x + 0.53, y + 1.42, mid, 2.3, 0.1, deep + 0.02);
	box(p, trim, x + 0.53, y + 1.5, mid, 2.36, 0.06, deep + 0.1);
	box(p, '#8d97a0', x + 0.53, y + 1.52, mid - 0.04, 2.12, 0.07, deep - 0.2);
	box(p, METAL, x + 1.1, y + 1.58, mid - 0.5, 0.46, 0.24, 0.38);
	for (const k of [-0.14, 0.2]) box(p, '#3f6fa8', x + k, y + 1.6, mid - 0.45, 0.3, 0.05, 0.6);
	// The office, one floor higher.
	const ox = x - 1.1;
	box(p, brick, ox, y, mid - 0.15, 0.98, 2.05, deep - 0.3);
	for (const wy of [0.72, 1.34]) {
		for (const k of [-0.22, 0.22]) {
			box(p, trim, ox + k, y + wy, front - 0.3, 0.29, 0.38, 0.05);
			box(p, GLASS, ox + k, y + wy + 0.05, front - 0.3, 0.2, 0.28, 0.08);
		}
		for (const k of [-0.7, -0.1, 0.5]) {
			box(p, trim, ox - 0.49, y + wy, mid + k, 0.05, 0.38, 0.29);
			box(p, GLASS, ox - 0.49, y + wy + 0.05, mid + k, 0.08, 0.28, 0.2);
		}
	}
	box(p, trim, ox, y, front - 0.3, 0.36, 0.52, 0.05);
	box(p, '#2f8f83', ox, y, front - 0.29, 0.26, 0.46, 0.07);
	box(p, STONE, ox, y - 0.02, front - 0.2, 0.46, 0.06, 0.18);
	box(p, trim, ox, y + 2.05, mid - 0.15, 1.08, 0.09, deep - 0.2);
	box(p, '#8d97a0', ox, y + 2.09, mid - 0.15, 0.86, 0.08, deep - 0.44);
	// The antenna that takes part in the mesh.
	tube(p, METAL, ox, y + 2.15, mid - 0.4, 0.17, 0.1);
	tube(p, trim, ox, y + 2.15, mid - 0.4, 0.045, 1.0, 0.035);
	for (const [k, wide] of [
		[2.62, 0.5],
		[2.84, 0.36]
	])
		box(p, METAL, ox, y + k, mid - 0.4, wide, 0.05, 0.05);
	return p;
}

/** A red roller door, one unit wide. */
export function shutter(p: Parts, x: number, y: number, z: number) {
	for (let i = 0; i < 5; i++) {
		box(p, i % 2 ? '#e2503c' : '#f0654f', x, y + i * 0.225, z, 0.97, 0.225, 0.06);
		if (i === 3)
			for (const k of [-0.3, 0, 0.3])
				box(p, GLASS, x + k, y + i * 0.225 + 0.05, z, 0.2, 0.13, 0.09);
	}
	return p;
}

/** One block between the streets, `s` wide. Everything in the list gets a line of its own around it. */
export function block(
	x: number,
	z: number,
	s: number,
	random: Random,
	kind: 'any' | 'tower' | 'house' = 'any'
) {
	const slab = new Parts();
	const list: Parts[] = [slab];
	const half = s / 2;
	box(slab, '#c9bfae', x, -0.1, z, s, 0.19, s);
	box(slab, STONE, x, 0, z, s - 0.08, 0.1, s - 0.08);
	const green = new Parts();
	const lot = s - 1.06;
	const what = kind === 'tower' ? 2 : kind === 'house' ? 3 : random();
	const lawn = (gx: number, gz: number, w: number, d: number) =>
		box(slab, '#96cf78', gx, 0.02, gz, w, 0.1, d);
	if (what === 3) {
		// Concrete all the way to the street, so that the truck can get out.
		box(slab, '#cfc6b4', x + 0.53, 0.02, z + 0.98, 2.2, 0.09, s - 2.16);
		for (const side of [-0.53, 0.53, 1.59])
			box(slab, '#ffc93f', x + side, 0.03, z + 1.62, 0.05, 0.09, 0.9);
		lawn(x - 1.1, z + 1.55, 0.95, 0.7);
		tree(green, x - 1.2, z + 1.6, 0.75, random);
		bush(green, x - 0.82, z + 1.72, random);
		list.push(firehouse(x, z));
	} else if (what === 2) {
		// Gravel, a fence and a hut around a cell tower.
		box(slab, '#cfc6b4', x, 0.02, z, lot, 0.1, lot);
		lawn(x, z, lot - 0.9, lot - 0.9);
		const hut = new Parts();
		box(hut, '#f1ece1', x + 0.95, 0.1, z - 0.7, 0.62, 0.52, 0.5);
		box(hut, '#66767d', x + 0.95, 0.62, z - 0.7, 0.72, 0.07, 0.6);
		box(hut, '#f0503a', x + 0.85, 0.1, z - 0.44, 0.2, 0.36, 0.04);
		list.push(hut);
		const fence = new Parts();
		for (let i = 0; i <= 5; i++) {
			const at = -lot / 2 + (lot / 5) * i;
			for (const [fx, fz] of [
				[at, -lot / 2],
				[-lot / 2, at],
				[lot / 2, at]
			])
				box(fence, '#ffffff', x + fx, 0.1, z + fz, 0.11, 0.3, 0.11);
		}
		box(fence, '#ffffff', x, 0.23, z - lot / 2, lot, 0.09, 0.06);
		for (const side of [-1, 1])
			box(fence, '#ffffff', x + (side * lot) / 2, 0.23, z, 0.06, 0.09, lot);
		list.push(fence);
		tree(green, x - 1.05, z - 0.85, 0.9, random);
		bush(green, x - 1.1, z + 0.95, random);
		bush(green, x + 1.05, z + 0.9, random);
	} else if (what < 0.17) {
		// A park.
		lawn(x, z, lot + 0.35, lot + 0.35);
		const flip = random() < 0.5 ? 1 : -1;
		slab.add(
			new CylinderGeometry(0.88, 0.88, 0.1, 30).scale(1, 1, 0.72),
			STONE,
			x + flip * 0.62,
			0.09,
			z + 0.35
		);
		slab.add(
			new CylinderGeometry(0.74, 0.74, 0.1, 30).scale(1, 1, 0.68),
			'#5cc0de',
			x + flip * 0.62,
			0.1,
			z + 0.35
		);
		slab.add(
			new CylinderGeometry(0.3, 0.3, 0.1, 20).scale(1, 1, 0.5),
			'#9fe0f0',
			x + flip * 0.5,
			0.105,
			z + 0.3
		);
		for (let i = 0; i < 9; i++) {
			const a = i / 8;
			slab.add(
				new CylinderGeometry(0.17, 0.17, 0.03, 12),
				'#f3e4bf',
				x - flip * (1.5 - a * 1.6 + Math.sin(a * 5) * 0.22),
				0.13,
				z + 1.55 - a * 2.9
			);
		}
		const bench = new Parts();
		const bx = x - flip * 0.1;
		box(bench, '#b57a50', bx, 0.24, z + 1.15, 0.6, 0.05, 0.2);
		box(bench, '#b57a50', bx, 0.32, z + 1.05, 0.6, 0.16, 0.04);
		for (const k of [-0.22, 0.22]) box(bench, DARK, bx + k, 0.12, z + 1.15, 0.05, 0.13, 0.18);
		list.push(bench);
		for (let i = 0; i < 12; i++)
			ball(
				slab,
				pick(random, ['#ffffff', '#ffc93f', '#f58fa6']),
				x + flip * (0.2 + random() * 1.3),
				0.16,
				z - 0.75 + random() * 0.35,
				0.045
			);
		tree(green, x - flip * 1.05, z - 0.25, 1.1, random);
		tree(green, x + flip * 1.1, z - 0.72, 1, random);
		tree(green, x + flip * 0.3, z - 0.88, 0.8, random);
		tree(green, x - flip * 1.1, z + 1.25, 0.8, random);
	} else if (what < 0.29) {
		// A car park next to a shop.
		box(slab, '#8b979d', x, 0.02, z + 0.62, lot + 0.2, 0.09, lot * 0.5);
		for (let i = 0; i < 5; i++)
			box(slab, '#ffffff', x - 1.32 + i * 0.66, 0.03, z + 0.72, 0.04, 0.09, 1.1);
		list.push(flats(x - 0.2, z - 0.85, lot - 0.5, 0.95, 1, random));
		for (let i = 0; i < 4; i++) {
			if (random() < 0.3) continue;
			const one = car(
				pick(random, ['#f0503a', '#fff3e2', '#ffc93f', '#4f8fd0', '#46b57a', '#55646b'])
			);
			one.turn(Math.PI / 2, x - 0.99 + i * 0.66, 0.11, z + 0.72);
			list.push(one);
		}
		tree(green, x + lot / 2 - 0.15, z - 0.95, 0.95, random);
	} else if (what < 0.6) {
		// Four houses with gardens.
		lawn(x, z, lot + 0.3, lot + 0.3);
		box(slab, STONE, x, 0.03, z + 0.12, lot + 0.3, 0.1, 0.22);
		const w = lot * 0.37;
		for (const side of [-1, 1]) {
			list.push(house(x + side * lot * 0.265, z - 0.82, w + (random() - 0.5) * 0.16, 0.8, random));
			if (random() < 0.72)
				list.push(house(x + side * lot * 0.265, z + 1.0, w + (random() - 0.5) * 0.16, 0.8, random));
			else {
				tree(green, x + side * lot * 0.2, z + 0.95, 1.2, random);
				bush(green, x + side * lot * 0.42, z + 1.2, random);
			}
		}
		bush(green, x, z - 0.6, random);
		if (random() < 0.6) tree(green, x, z + 0.75, 0.75, random);
	} else {
		// Flats: low ones at the back, taller ones in front, so that the street behind stays in view.
		const left = lot * (0.42 + random() * 0.16);
		const right = lot - left - 0.12;
		list.push(flats(x - lot / 2 + left / 2, z - 0.9, left, 0.9, 1, random));
		if (random() < 0.65) list.push(flats(x + lot / 2 - right / 2, z - 0.9, right, 0.9, 1, random));
		else {
			lawn(x + lot / 2 - right / 2, z - 0.9, right, 1.0);
			tree(green, x + lot / 2 - right / 2, z - 0.85, 1.1, random);
		}
		const wide = lot * (0.4 + random() * 0.2);
		list.push(flats(x - lot / 2 + wide / 2, z + 0.85, wide, 1.15, random() < 0.5 ? 3 : 2, random));
		list.push(
			flats(x + lot / 2 - (lot - wide - 0.12) / 2, z + 0.85, lot - wide - 0.12, 1.15, 2, random)
		);
	}
	lamp(green, x - half + 0.13, z + half - 0.13, 1);
	lamp(green, x + half - 0.13, z - half + 0.13, -1);
	if (random() < 0.5) {
		tube(green, '#f0503a', x + half - 0.18, 0.1, z + half - 0.2, 0.075, 0.24);
		ball(green, '#f0503a', x + half - 0.18, 0.35, z + half - 0.2, 0.08);
	} else box(green, '#3f8f66', x + half - 0.2, 0.1, z + half - 0.22, 0.18, 0.28, 0.18);
	list.push(green);
	return list;
}

/** A lattice mast, 4 units tall. */
export function mast() {
	const p = new Parts();
	const at = (level: number, i: number) => {
		const r = 0.62 - level * 0.13;
		const a = Math.PI / 4 + (i * Math.PI) / 2;
		return new Vector3(Math.cos(a) * r, level, Math.sin(a) * r);
	};
	for (let i = 0; i < 4; i++) {
		tube(p, '#b9b2a4', at(0, i).x, 0, at(0, i).z, 0.12, 0.09);
		for (let level = 0; level < 4; level++) {
			const paint = level % 2 ? '#ffffff' : '#f0503a';
			rod(p, paint, at(level, i), at(level + 1, i), 0.05);
			rod(p, paint, at(level, i), at(level + 1, (i + 1) % 4), 0.03);
			rod(p, paint, at(level + 1, i), at(level + 1, (i + 1) % 4), 0.032);
		}
	}
	tube(p, '#ffffff', 0, 4, 0, 0.04, 0.55);
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
		box(p, '#fff3e2', Math.cos(a) * 0.24, 3.9, Math.sin(a) * 0.24, 0.17, 0.62, 0.17);
	}
	p.add(
		new SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, 1.1).rotateX(Math.PI / 2),
		'#ffffff',
		0.05,
		3.35,
		0.2
	);
	return p;
}

/** Bright red, facing along x. */
export function engine() {
	const p = new Parts();
	const red = '#e23a28';
	for (const wx of [-0.72, -0.4, 0.68])
		for (const s of [-1, 1]) {
			p.add(
				new CylinderGeometry(0.17, 0.17, 0.12, 16).rotateX(Math.PI / 2),
				'#2c383e',
				wx,
				0.17,
				s * 0.33
			);
			p.add(
				new CylinderGeometry(0.08, 0.08, 0.14, 12).rotateX(Math.PI / 2),
				METAL,
				wx,
				0.17,
				s * 0.33
			);
		}
	box(p, red, -0.27, 0.16, 0, 1.5, 0.62, 0.74);
	box(p, red, 0.78, 0.16, 0, 0.62, 0.72, 0.74);
	box(p, '#fff3e2', 0, 0.36, 0, 2.17, 0.09, 0.77);
	box(p, '#bfe6f2', 1.08, 0.5, 0, 0.05, 0.28, 0.62);
	for (const s of [-1, 1]) {
		box(p, '#bfe6f2', 0.82, 0.52, s * 0.37, 0.34, 0.25, 0.04);
		for (const k of [-0.75, -0.35, 0.05]) box(p, METAL, k, 0.47, s * 0.37, 0.32, 0.24, 0.04);
		box(p, '#fff6d8', 1.09, 0.24, s * 0.25, 0.04, 0.1, 0.13);
	}
	box(p, METAL, 1.12, 0.13, 0, 0.08, 0.09, 0.78);
	// The ladder on the roof.
	for (const s of [-1, 1]) box(p, METAL, -0.28, 0.86, s * 0.14, 1.55, 0.06, 0.05);
	for (let i = 0; i < 8; i++) box(p, METAL, -0.98 + i * 0.2, 0.87, 0, 0.05, 0.04, 0.28);
	box(p, DARK, -0.6, 0.78, 0, 0.3, 0.09, 0.4);
	box(p, DARK, 0.72, 0.88, 0, 0.17, 0.05, 0.6);
	return p;
}
