/** Ducks that paddle, fly about, flee the boat and lose their temper. Flock decides what they do, Ducks draws them. */
import {
	BoxGeometry,
	BufferAttribute,
	Color,
	ConeGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	SphereGeometry,
	TorusGeometry,
	Vector3,
	type BufferGeometry,
	type Material
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD } from './course';
import { wave } from './water';

export interface DuckSpot {
	x: number;
	y: number;
	z: number;
	r: number;
}

interface Point {
	x: number;
	z: number;
}
type Boat = Point & { speed: number };
type Splash = (x: number, z: number, count: number) => void;

/** How close to the edge of the water a duck may get. */
export const EDGE = 0.9;
const X = WORLD.w / 2 - EDGE;
const Z = WORLD.h / 2 - EDGE;
const AVOID = 1.25;
/** The buoy in the visitor's hand hits a duck this close, and must get this far off to hit it again. */
const HIT = 0.85;
const CLEAR_OF_HIT = 1.15;
export const ANGER = 1.6;
/** A gesture age that is over. Not Infinity, whose sine is NaN. */
const PAST = 100;

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const turnBy = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** The same share of the way there in the same time, whatever the frame rate. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const smooth = (v: number) => {
	const u = clamp(v, 0, 1);
	return u * u * (3 - 2 * u);
};
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export interface Duck {
	x: number;
	y: number;
	z: number;
	heading: number;
	speed: number;
	state: 'paddle' | 'fly' | 'skid' | 'angry';
	/** Seconds spent in this state. */
	age: number;
	/** Counts down to a take-off that a neighbour set off; negative when there is none. */
	nerves: number;
	/** Counts down to a flight just for the fun of it. */
	restless: number;
	/** True for that kind of flight, false when fleeing. */
	lazy: boolean;
	/** The flight is a cubic curve: from, two bends, to. */
	from: Point;
	bend: Point;
	sweep: Point;
	to: Point;
	duration: number;
	height: number;
	/** What last hit it, and the shove that is still carrying it away. */
	foe: Point;
	shove: Point;
	/** The held buoy is still against it, so that is not a new hit. */
	touching: boolean;
	/** 0 calm, 1 furious. */
	anger: number;
	/** How far it leans into a turn in the air. */
	bank: number;
	/** 1 while it holds its wings still. */
	glide: number;
	/** 0 folded, 1 wide open. */
	spread: number;
	/** Wing beat, -1 to 1, and the same a moment later for the outer wing. */
	flap: number;
	follow: number;
	/** 0 to 1, head down in the water. */
	dip: number;
	/** -1 to 1, tail from side to side. */
	shake: number;
	gesture: 'dip' | 'shake';
	gestureAge: number;
	nextGesture: number;
	phase: number;
}

export class Flock {
	readonly ducks: Duck[] = [];
	private placed = false;
	private seed: number;

	constructor(count = 7, seed = 7) {
		this.seed = seed;
		for (let i = 0; i < count; i++) {
			this.ducks.push({
				x: 0,
				y: 0,
				z: 0,
				heading: this.random() * Math.PI * 2,
				speed: 0,
				state: 'paddle',
				age: 0,
				nerves: -1,
				restless: 1 + i * 2.5 + this.random() * 3,
				lazy: false,
				from: { x: 0, z: 0 },
				bend: { x: 0, z: 0 },
				sweep: { x: 0, z: 0 },
				to: { x: 0, z: 0 },
				duration: 1,
				height: 2,
				foe: { x: 0, z: 0 },
				shove: { x: 0, z: 0 },
				touching: false,
				anger: 0,
				bank: 0,
				glide: 0,
				spread: 0,
				flap: 0,
				follow: 0,
				dip: 0,
				shake: 0,
				gesture: 'dip',
				gestureAge: PAST,
				nextGesture: 1 + this.random() * 6,
				phase: this.random() * 100
			});
		}
	}

	private random() {
		this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
		return this.seed / 4294967296;
	}

	private airborne() {
		let n = 0;
		for (const duck of this.ducks) if (duck.state === 'fly') n++;
		return n;
	}

	update(
		t: number,
		dt: number,
		boat: Boat,
		avoid: Point[],
		splash: Splash,
		held: Point | null = null
	) {
		// Only now is it known where the boat and buoys are, and nobody has seen the ducks yet.
		if (!this.placed) this.place(boat, avoid);
		const step = dt > 0 ? Math.min(dt, 0.05) : 0;
		for (const duck of this.ducks) {
			if (step) {
				duck.age += step;
				if (duck.state === 'fly') this.fly(duck, step, boat, avoid, splash);
				else {
					this.feel(duck, held);
					this.swim(duck, t, step, boat, avoid, held);
					this.decide(duck, step, boat, avoid, splash);
				}
				this.pose(duck, step);
			}
			duck.y = wave(duck.x, duck.z, t);
			if (duck.state === 'fly') {
				const u = Math.min(1, duck.age / duck.duration);
				duck.y +=
					duck.height *
					(duck.lazy
						? // Climbs, cruises, comes down.
							smooth(u / 0.28) * smooth((1 - u) / 0.3)
						: 4 * u * (1 - u));
			} else if (duck.state === 'angry') {
				// Stamping about.
				duck.y += Math.abs(Math.sin(duck.age * 11)) * 0.12 * smooth((ANGER - duck.age) * 3);
			}
		}
	}

	private place(boat: Boat, avoid: Point[]) {
		this.placed = true;
		this.ducks.forEach((duck, i) => {
			let best = -Infinity;
			for (let k = 0; k < 40; k++) {
				const p = {
					x: (this.random() * 2 - 1) * (X - 0.5),
					z: (this.random() * 2 - 1) * (Z - 0.5)
				};
				let room = Math.min(2.5, gap(p, boat) - 3.5);
				for (const o of avoid) room = Math.min(room, gap(p, o) - AVOID);
				for (let j = 0; j < i; j++) room = Math.min(room, gap(p, this.ducks[j]) - 1.5);
				if (room > best) {
					best = room;
					duck.x = p.x;
					duck.z = p.z;
				}
			}
		});
	}

	/** Has the buoy in the visitor's hand just run into it? */
	private feel(duck: Duck, held: Point | null) {
		const d = held ? gap(duck, held) : Infinity;
		if (d > CLEAR_OF_HIT) duck.touching = false;
		if (!held || d >= HIT || duck.touching) return;
		duck.touching = true;
		duck.foe.x = held.x;
		duck.foe.z = held.z;
		const away = d > 0.01 ? Math.atan2(duck.z - held.z, duck.x - held.x) : duck.heading + Math.PI;
		duck.shove.x = Math.cos(away) * 3.6;
		duck.shove.z = Math.sin(away) * 3.6;
		duck.state = 'angry';
		duck.age = 0;
		duck.speed = 0;
		duck.nerves = -1;
		duck.gestureAge = PAST;
	}

	private swim(duck: Duck, t: number, dt: number, boat: Boat, avoid: Point[], held: Point | null) {
		// Until it has been hit, it takes no notice of the held buoy: sliding clear would dodge every hit.
		const ignored = (o: Point) => !!held && !duck.touching && gap(o, held) < 0.05;
		let pushX = 0;
		let pushZ = 0;
		const shy = (o: Point, reach: number, strength: number) => {
			const d = gap(duck, o);
			if (d >= reach) return;
			const k = (strength * (reach - d)) / reach / (d || 1);
			pushX += (duck.x - o.x || 0.01) * k;
			pushZ += (duck.z - o.z) * k;
		};
		for (const o of avoid) if (!ignored(o)) shy(o, AVOID + 0.9, 5);
		for (const o of this.ducks) if (o !== duck && o.state !== 'fly') shy(o, 1.3, 2);
		shy(boat, 3, 2);
		pushX -= Math.sign(duck.x) * Math.max(0, Math.abs(duck.x) - (X - 1.2)) * 1.6;
		pushZ -= Math.sign(duck.z) * Math.max(0, Math.abs(duck.z) - (Z - 1.2)) * 1.6;

		const push = Math.hypot(pushX, pushZ);
		let turn = Math.sin(t * 0.43 + duck.phase) * 0.5 + Math.sin(t * 0.97 + duck.phase * 2) * 0.3;
		if (push > 0.05) {
			const want = Math.atan2(
				Math.sin(duck.heading) * 0.3 + pushZ,
				Math.cos(duck.heading) * 0.3 + pushX
			);
			turn = clamp(turnBy(duck.heading, want) * 4, -3, 3);
		}
		if (duck.state === 'angry') {
			const face = Math.atan2(duck.foe.z - duck.z, duck.foe.x - duck.x);
			turn = clamp(turnBy(duck.heading, face) * 9, -9, 9);
			duck.speed = 0;
		} else if (duck.state === 'skid') {
			turn *= 0.3;
			duck.speed *= Math.exp(-dt * 2.6);
			if (duck.speed < 0.5) duck.state = 'paddle';
		} else {
			// Stops to have its head under water.
			const cruise = duck.dip > 0.1 ? 0.05 : 0.28 + Math.sin(t * 0.31 + duck.phase) * 0.12;
			duck.speed += (cruise + Math.min(0.8, push * 0.5) - duck.speed) * ease(3, dt);
		}
		duck.heading = turnBy(0, duck.heading + turn * dt);
		// The shove dies away; this is its exact distance for the step, so frame rate doesn't matter.
		const carried = ease(6, dt) / 6;
		duck.x += Math.cos(duck.heading) * duck.speed * dt + duck.shove.x * carried;
		duck.z += Math.sin(duck.heading) * duck.speed * dt + duck.shove.z * carried;
		duck.shove.x *= Math.exp(-dt * 6);
		duck.shove.z *= Math.exp(-dt * 6);

		// A buoy dropped right on top of it: slide out from under, without jumping.
		for (const o of avoid) {
			const d = gap(duck, o);
			if (d >= AVOID || ignored(o)) continue;
			const k = Math.min(AVOID - d, Math.min(1.8, (AVOID - d) * 5) * dt) / (d || 1);
			duck.x += (duck.x - o.x || 0.01) * k;
			duck.z += (duck.z - o.z) * k;
		}
		duck.x = clamp(duck.x, -X, X);
		duck.z = clamp(duck.z, -Z, Z);
	}

	/** Whether to take off: the boat, its temper, a jumpy neighbour, or just because. */
	private decide(duck: Duck, dt: number, boat: Boat, avoid: Point[], splash: Splash) {
		// Just landed: give it a moment before it can be off again.
		if (duck.state === 'skid' && duck.age < 0.35) return;
		const moving = boat.speed > 0.3;
		const reach = moving ? clamp(2.8 + (boat.speed - 2) * 0.5, 2.4, 3.8) : 1.6;
		if (gap(duck, boat) < reach) {
			this.flee(duck, boat, boat, avoid, splash);
			if (!moving) return;
			for (const o of this.ducks) {
				if (o.state === 'paddle' && o.nerves < 0 && gap(o, duck) < 2.2 && this.random() < 0.6) {
					o.nerves = 0.15 + this.random() * 0.35;
				}
			}
			return;
		}
		if (duck.state === 'angry') {
			if (duck.age >= ANGER) this.flee(duck, duck.foe, boat, avoid, splash);
			return;
		}
		if (duck.nerves >= 0) {
			duck.nerves -= dt;
			// Never the whole flock at once.
			if (duck.nerves < 0 && this.airborne() < 3) this.flee(duck, boat, boat, avoid, splash);
			return;
		}
		if (duck.state !== 'paddle') return;
		duck.restless -= dt;
		if (duck.restless > 0) return;
		if (this.airborne() < 2 && gap(duck, boat) > 6) this.wander(duck, boat, avoid, splash);
		else duck.restless = 1 + this.random() * 4;
	}

	/** An open place to come down, as cheap as `extra` and the things in the way allow. */
	private landing(
		duck: Duck,
		boat: Boat,
		avoid: Point[],
		extra: (p: Point, far: number) => number
	) {
		let best = Infinity;
		for (let k = 0; k < 60; k++) {
			const p = { x: (this.random() * 2 - 1) * (X - 0.6), z: (this.random() * 2 - 1) * (Z - 0.6) };
			let cost = extra(p, gap(p, duck));
			const near = gap(p, boat);
			if (near < 6) cost += 100 + (6 - near) * 20;
			for (const o of avoid) if (gap(p, o) < AVOID + 0.3) cost += 40;
			for (const o of this.ducks) {
				if (o !== duck && gap(p, o.state === 'fly' ? o.to : o) < 1.4) cost += 10;
			}
			if (cost < best) {
				best = cost;
				duck.to.x = p.x;
				duck.to.z = p.z;
			}
		}
	}

	private flee(duck: Duck, threat: Point, boat: Boat, avoid: Point[], splash: Splash) {
		const d = gap(duck, threat);
		const awayX = d > 0.01 ? (duck.x - threat.x) / d : Math.cos(duck.heading);
		const awayZ = d > 0.01 ? (duck.z - threat.z) / d : Math.sin(duck.heading);
		this.landing(duck, boat, avoid, (p, far) => {
			const onward = ((p.x - duck.x) * awayX + (p.z - duck.z) * awayZ) / (far || 1);
			return far * 0.3 + Math.max(0, 3 - far) * 3 - onward * 2.5;
		});
		// The curve leaves straight away from the threat and only then swings round to the landing place.
		const swing = Math.min(4.5, gap(duck.to, duck) * 0.6);
		duck.bend.x = clamp(duck.x + awayX * swing, -X, X);
		duck.bend.z = clamp(duck.z + awayZ * swing, -Z, Z);
		duck.sweep.x = duck.bend.x * 0.4 + duck.to.x * 0.6;
		duck.sweep.z = duck.bend.z * 0.4 + duck.to.z * 0.6;
		duck.height = 2 + this.random() * 0.6;
		this.takeOff(duck, false, 6, 1.5, splash);
	}

	/** A flight for the fun of it: a long curve to somewhere else, or once round and back. */
	private wander(duck: Duck, boat: Boat, avoid: Point[], splash: Splash) {
		const fx = Math.cos(duck.heading);
		const fz = Math.sin(duck.heading);
		// Turn towards the middle, where there is room.
		const side = fz * duck.x - fx * duck.z > 0 ? 1 : -1;
		const loop = this.random() < 0.45;
		const size = 5 + this.random() * 4;
		this.landing(duck, boat, avoid, (p, far) => Math.abs(far - (loop ? 2 : 9)));
		const { x, z, to } = duck;
		const out = loop ? size : size * 0.7;
		const lean = loop ? size : size * 0.5;
		duck.bend.x = clamp(x + fx * out - fz * side * lean, -X, X);
		duck.bend.z = clamp(z + fz * out + fx * side * lean, -Z, Z);
		duck.sweep.x = clamp(to.x - fx * out - fz * side * (loop ? lean : -lean), -X, X);
		duck.sweep.z = clamp(to.z - fz * out + fx * side * (loop ? lean : -lean), -Z, Z);
		duck.height = 2.2 + this.random() * 1.2;
		this.takeOff(duck, true, 3.4, 4.5, splash);
	}

	private takeOff(duck: Duck, lazy: boolean, pace: number, shortest: number, splash: Splash) {
		duck.from.x = duck.x;
		duck.from.z = duck.z;
		const { from, bend, sweep, to } = duck;
		const legs = [gap(from, bend), gap(bend, sweep), gap(sweep, to)];
		// The curve is shorter than the legs round it; the longest leg caps how fast it can go anywhere on it.
		duck.duration = Math.max(
			shortest,
			((legs[0] + legs[1] + legs[2]) * 0.8) / pace,
			(Math.max(...legs) * 3) / 8
		);
		duck.lazy = lazy;
		duck.state = 'fly';
		duck.age = 0;
		duck.speed = 0;
		duck.nerves = -1;
		duck.gestureAge = PAST;
		duck.shove.x = duck.shove.z = 0;
		duck.touching = false;
		splash(duck.x, duck.z, 6);
	}

	private fly(duck: Duck, dt: number, boat: Boat, avoid: Point[], splash: Splash) {
		const u = Math.min(1, duck.age / duck.duration);
		const { from, bend, sweep, to } = duck;
		// Things have moved since it chose where to land, so it shifts the spot, a little at a time.
		if (u < 0.8) {
			const off = (o: Point, reach: number, pace: number) => {
				const d = gap(to, o);
				if (d >= reach) return;
				to.x = clamp(to.x + ((to.x - o.x || 0.01) / (d || 1)) * pace * dt, -X, X);
				to.z = clamp(to.z + ((to.z - o.z) / (d || 1)) * pace * dt, -Z, Z);
			};
			off(boat, 3.5, 3);
			for (const o of avoid) off(o, AVOID + 0.2, 2);
			for (const o of this.ducks) if (o !== duck) off(o.state === 'fly' ? o.to : o, 1.2, 1.5);
		}
		// Slower at both ends, but never stopped.
		const p = u - Math.sin(u * Math.PI * 2) / (Math.PI * 4);
		const q = 1 - p;
		const beforeX = duck.x;
		const beforeZ = duck.z;
		const a = q * q * q;
		const b = 3 * q * q * p;
		const c = 3 * q * p * p;
		const d = p * p * p;
		duck.x = from.x * a + bend.x * b + sweep.x * c + to.x * d;
		duck.z = from.z * a + bend.z * b + sweep.z * c + to.z * d;
		const dx = duck.x - beforeX;
		const dz = duck.z - beforeZ;
		let turn = 0;
		if (dx || dz) {
			turn = turnBy(duck.heading, Math.atan2(dz, dx)) * ease(9, dt);
			duck.heading = turnBy(0, duck.heading + turn);
		}
		duck.bank += (clamp((turn / dt) * 0.4, -0.7, 0.7) - duck.bank) * ease(4, dt);
		if (u < 1) return;
		duck.state = 'skid';
		duck.age = 0;
		duck.speed = Math.min(2.2, Math.hypot(to.x - sweep.x, to.z - sweep.z) / duck.duration);
		duck.restless = 6 + this.random() * 18;
		splash(duck.x, duck.z, 9);
	}

	/** Wings, temper, head and tail. */
	private pose(duck: Duck, dt: number) {
		const flying = duck.state === 'fly';
		const angry = duck.state === 'angry';
		const u = flying ? duck.age / duck.duration : 0;
		const gliding =
			flying && duck.lazy && u > 0.25 && u < 0.85 && Math.sin(duck.age * 1.9 + duck.phase) > 0.2;
		duck.glide += ((gliding ? 1 : 0) - duck.glide) * ease(5, dt);
		const open = flying ? 1 : angry ? 0.65 : duck.state === 'skid' && duck.age < 0.25 ? 0.8 : 0;
		duck.spread += (open - duck.spread) * ease(flying || angry ? 18 : 7, dt);
		duck.anger += ((angry ? 1 : 0) - duck.anger) * ease(angry ? 16 : 6, dt);
		if (!flying) duck.bank -= duck.bank * ease(8, dt);
		const beat = angry ? 17 : duck.lazy && flying ? 13 : 21;
		const strength = duck.spread * (1 - duck.glide);
		duck.flap = Math.sin(duck.age * beat) * strength;
		duck.follow = Math.sin(duck.age * beat - 1.1) * strength;

		duck.gestureAge += dt;
		duck.nextGesture -= dt;
		if (duck.nextGesture <= 0 && duck.state === 'paddle') {
			duck.gesture = this.random() < 0.5 ? 'dip' : 'shake';
			duck.gestureAge = 0;
			duck.nextGesture = 3 + this.random() * 7;
		}
		const length = duck.gesture === 'dip' ? 1.6 : 0.8;
		const rise = duck.gestureAge < length ? Math.sin((duck.gestureAge / length) * Math.PI) : 0;
		const dip = duck.gesture === 'dip' ? Math.min(1, rise * 1.6) : 0;
		const shake = duck.gesture === 'shake' ? rise * Math.sin(duck.gestureAge * 28) : 0;
		duck.dip += (dip - duck.dip) * ease(14, dt);
		duck.shake += (shake - duck.shake) * ease(30, dt);
	}
}

// ---- Looks. Everything faces +x with the water at y = 0. ----

/** Picks a colour for a point of a shape. */
type Paint = (x: number, y: number, z: number) => string;

/** Colours a shape point by point. The shapes are fine enough that the patches still look crisp. */
function paint(g: BufferGeometry, colour: string | Paint) {
	g.deleteAttribute('uv');
	const at = g.getAttribute('position');
	const colours = new Float32Array(at.count * 3);
	const c = new Color();
	for (let i = 0; i < at.count; i++) {
		const own = typeof colour === 'string';
		c.set(own ? colour : colour(at.getX(i), at.getY(i), at.getZ(i))).toArray(colours, i * 3);
	}
	g.setAttribute('color', new BufferAttribute(colours, 3));
	return g;
}

/** Bends every point of a shape and works the normals out again. */
function mould(g: BufferGeometry, bend: (p: Vector3) => void) {
	const at = g.getAttribute('position');
	const p = new Vector3();
	for (let i = 0; i < at.count; i++) {
		bend(p.fromBufferAttribute(at, i));
		at.setXYZ(i, p.x, p.y, p.z);
	}
	g.computeVertexNormals();
	return g;
}

/** The other wing. Mirroring turns the faces inside out, so two corners of each are swapped back. */
function mirrored(g: BufferGeometry) {
	const m = g.clone().scale(1, 1, -1);
	const index = m.getIndex()!;
	for (let i = 0; i < index.count; i += 3) {
		const second = index.getX(i + 1);
		index.setX(i + 1, index.getX(i + 2));
		index.setX(i + 2, second);
	}
	return m;
}

/**
 * A flat blade reaching out to +z, narrowing and sweeping back. Its stripes run along its own grid, so
 * they stay straight however it is shaped.
 */
function blade(
	length: number,
	root: number,
	tip: number,
	sweep: number,
	colour: (back: number, out: number) => string
) {
	const g = new BoxGeometry(1, 0.026, 1, 8, 1, 8).translate(0, 0, 0.5);
	const at = g.getAttribute('position');
	const colours = new Float32Array(at.count * 3);
	const c = new Color();
	for (let i = 0; i < at.count; i++) {
		const x = at.getX(i);
		const out = at.getZ(i);
		c.set(colour(x, out)).toArray(colours, i * 3);
		const chord = root + (tip - root) * out ** 1.5;
		at.setXYZ(i, x * chord - sweep * out * out, at.getY(i) * (1 - 0.6 * out), out * length);
	}
	g.deleteAttribute('uv');
	g.setAttribute('color', new BufferAttribute(colours, 3));
	g.computeVertexNormals();
	return g;
}

interface Plumage {
	body: Paint;
	/** Painted by place on the unit ball the folded wing is made from. */
	folded: Paint;
	wing: string;
	tip: string;
	speculum: string;
	edge: string;
	tail: string;
	head: Paint;
	bill: string;
	curl: boolean;
}

const INK = '#16252b';
const WHITE = '#fdfaf2';
const BLUE = '#2f5fd0';

/** Repeatable speckle for the hen. */
const mottle = (x: number, y: number, z: number) => {
	const n = Math.sin(
		Math.floor(x * 17) * 12.9 + Math.floor(y * 22) * 78.2 + Math.floor(z * 17) * 37.7
	);
	const v = (n * 4375.85) % 1;
	return Math.abs(v) < 0.25 ? '#6e4a30' : v > 0.6 ? '#c99a68' : '#a2734a';
};

/**
 * Speculum: a blue flash low on the folded wing with a white line each side; the tip is darker. The scene
 * only draws ink round the outside of a duck, so the wing has its own line painted round its rim.
 */
const folded =
	(wing: Paint, tip: string, rim: string, speculum: string, edge: string): Paint =>
	(x, y, z) => {
		if (Math.abs(z) < 0.36) return rim;
		if (x < -0.62) return tip;
		if (x < 0.3 && y < 0.12) {
			if (y > -0.04 || y < -0.62) return edge;
			return speculum;
		}
		return wing(x, y, z);
	};

const PLUMAGE: Record<'drake' | 'hen' | 'white', Plumage> = {
	drake: {
		body: (x, y) => {
			if (x > 0.17 && y < 0.25) return '#8c3f28';
			if (x < -0.27) return '#1d2427';
			return y > 0.215 ? '#8d8175' : '#d5dadb';
		},
		folded: folded(() => '#857a72', '#4d443f', '#4d443f', BLUE, WHITE),
		wing: '#857a72',
		tip: '#4d443f',
		speculum: BLUE,
		edge: WHITE,
		tail: '#1d2427',
		head: (x, y, z) => {
			if (y < 0.085) return '#8c3f28';
			if (y < 0.13) return WHITE;
			return y > 0.245 && x < 0.15 && Math.abs(z) > 0.02 ? '#2fae6e' : '#14764c';
		},
		bill: '#ffc62e',
		curl: true
	},
	hen: {
		body: mottle,
		folded: folded(mottle, '#4f3524', '#4f3524', BLUE, WHITE),
		wing: '#7d5736',
		tip: '#4f3524',
		speculum: BLUE,
		edge: WHITE,
		tail: '#a88058',
		head: (x, y, z) => {
			if (y > 0.285) return '#6e4a30';
			// The dark line through the eye.
			if (x > 0.02 && Math.abs(y - 0.235 + (x - 0.15) * 0.15) < 0.024 && Math.abs(z) > 0.05)
				return '#57381f';
			return y < 0.13 ? '#a2734a' : '#d3aa7c';
		},
		bill: '#f08a24',
		curl: false
	},
	white: {
		body: (x, y) => (y < 0.09 ? '#e4ecee' : WHITE),
		folded: (x, y, z) => {
			if (Math.abs(z) < 0.36) return '#a9bfc8';
			return x < -0.6 ? '#c3d2d8' : y < -0.05 ? '#d5e2e6' : '#e9f0f0';
		},
		wing: '#e3ebed',
		tip: '#b5c8cf',
		speculum: '#dbe6e9',
		edge: WHITE,
		tail: WHITE,
		head: () => WHITE,
		bill: '#ff8a1f',
		curl: false
	}
};
const MIX = ['drake', 'hen', 'white', 'drake', 'hen', 'drake', 'hen'] as const;

/** Where the head and neck hinge on the body. */
const NECK = { x: 0.2, y: 0.17 };

function shapes(look: Plumage) {
	const ball = (w = 20, h = 14) => new SphereGeometry(1, w, h);

	// Long and low like a boat: flat underneath, full in the breast, narrowing to a lifted stern.
	const body = mould(new SphereGeometry(1, 40, 28), (p) => {
		const { x, y, z } = p;
		const stern = Math.max(0, -x);
		p.set(
			x * 0.37 - 0.03,
			0.115 + y * (y < 0 ? 0.12 : 0.165) * (1 - 0.25 * stern ** 3) + 0.11 * stern ** 3,
			z * 0.225 * (1 - (x < 0 ? 0.5 * x * x : 0.1 * x * x))
		);
	});

	// Hinged at its root, pointing back and up.
	const tail = [
		paint(
			new ConeGeometry(0.095, 0.21, 14)
				.translate(0, 0.07, 0)
				.rotateZ(Math.PI / 2 - 0.5)
				.scale(1, 0.75, 1.3),
			look.tail
		)
	];
	// The drake's curled feather.
	if (look.curl) {
		const curl = new TorusGeometry(0.028, 0.012, 6, 14, 3.8)
			.rotateZ(-0.5)
			.translate(-0.095, 0.088, 0);
		tail.push(paint(curl, look.tail));
	}

	// In the neck's own frame, hinge at the origin.
	const neck = new CylinderGeometry(0.072, 0.108, 0.21, 20, 12)
		.rotateZ(-0.34)
		.translate(0.045, 0.085, 0);
	const skull = new SphereGeometry(1, 36, 28).scale(0.135, 0.115, 0.11).translate(0.11, 0.215, 0);
	// A broad flat bill, a little wider at the tip.
	const upper = mould(ball(), (p) => {
		p.set(
			p.x * 0.11 + 0.255,
			p.y * (0.03 - 0.008 * p.x) + 0.193 - 0.008 * p.x,
			p.z * 0.064 * (1 + 0.16 * p.x)
		);
	});
	const lower = paint(ball(16, 10).scale(0.088, 0.018, 0.052).translate(0.07, 0, 0), look.bill);
	const parts = [paint(neck, look.head), paint(skull, look.head), paint(upper, look.bill)];
	for (const side of [-1, 1]) {
		parts.push(
			paint(new SphereGeometry(0.029, 12, 10).translate(0.158, 0.24, side * 0.096), INK),
			paint(new SphereGeometry(0.01, 8, 6).translate(0.17, 0.252, side * 0.121), '#ffffff')
		);
	}
	const head = mergeGeometries(parts);
	// The same head, flushed.
	const cross = head.clone();
	const colours = cross.getAttribute('color');
	const red = new Color('#e0301e');
	const c = new Color();
	for (let i = 0; i < colours.count; i++) {
		c.fromBufferAttribute(colours, i);
		// The dark and white eyes stay as they are.
		if (c.r + c.g + c.b > 0.1 && c.r + c.g + c.b < 2.9) c.lerp(red, 0.55);
		colours.setXYZ(i, c.r, c.g, c.b);
	}

	// Low at the front, so they scowl.
	const brows = mergeGeometries(
		[-1, 1].map((side) =>
			paint(
				new BoxGeometry(0.11, 0.032, 0.035)
					.rotateZ(-0.5)
					.rotateY(side * 0.25)
					.translate(0.17, 0.282, side * 0.093),
				INK
			)
		)
	);

	const wings = mergeGeometries(
		[-1, 1].map((side) => {
			const g = paint(new SphereGeometry(1, 30, 20), look.folded);
			// Painted first, on the ball; then pointed at the back and laid along the flank and back.
			mould(g, (p) => {
				p.y *= 1 - 0.55 * Math.max(0, -p.x);
				p.z *= 1 - 0.5 * Math.max(0, -p.x);
			});
			g.scale(0.27, 0.088, 0.045)
				.rotateX(-side * 0.55)
				.rotateZ(-0.13)
				.rotateY(-side * 0.08)
				.translate(-0.1, 0.215, side * 0.172);
			// Drawn in towards the stern along with the body.
			return mould(g, (p) => {
				p.z -= side * 1.2 * Math.max(0, -0.1 - p.x) ** 2;
			});
		})
	);

	// Open wings: a broad inner part and a tapered, swept outer one.
	const inner = blade(0.24, 0.21, 0.2, 0, (back) => {
		if (back < -0.4) return look.edge;
		if (back < -0.15) return look.speculum;
		return back < -0.05 ? look.edge : look.wing;
	});
	const outer = blade(0.3, 0.2, 0.04, 0.12, (back, out) => (out > 0.4 ? look.tip : look.wing));

	return {
		body: paint(body, look.body),
		tail: mergeGeometries(tail),
		head,
		cross,
		lower,
		brows,
		wings,
		inner: [mirrored(inner), inner],
		outer: [mirrored(outer), outer]
	};
}

interface Model {
	shape: ReturnType<typeof shapes>;
	root: Group;
	neck: Group;
	head: Mesh;
	lower: Mesh;
	brows: Mesh;
	tail: Mesh;
	folded: Mesh;
	/** Left then right: the shoulder, and the elbow further out. */
	wings: { shoulder: Mesh; elbow: Mesh }[];
}

export class Ducks {
	readonly group = new Group();
	private flock: Flock;
	private models: Model[];
	private time = 0;

	constructor(toon: (color: string) => Material, count = 7) {
		this.flock = new Flock(count);
		// One material for everything: the colours are painted on the shapes.
		const material = toon('#ffffff');
		material.vertexColors = true;
		const made = new Map<Plumage, ReturnType<typeof shapes>>();
		const add = (to: Group | Mesh, g: BufferGeometry, x = 0, y = 0, z = 0) => {
			const mesh = new Mesh(g, material);
			mesh.position.set(x, y, z);
			to.add(mesh);
			return mesh;
		};
		this.models = this.flock.ducks.map((_, i) => {
			const look = PLUMAGE[MIX[i % MIX.length]];
			let shape = made.get(look);
			if (!shape) made.set(look, (shape = shapes(look)));
			const root = new Group();
			root.scale.setScalar(0.92);
			root.rotation.order = 'YZX';
			add(root, shape.body);
			const tail = add(root, shape.tail, -0.35, 0.21);
			const neck = new Group();
			root.add(neck);
			const head = add(neck, shape.head);
			const lower = add(neck, shape.lower, 0.185, 0.168);
			const brows = add(neck, shape.brows);
			const folded = add(root, shape.wings);
			const wings = [-1, 1].map((side, k) => {
				const shoulder = add(root, shape.inner[k], 0.02, 0.235, side * 0.15);
				shoulder.rotation.order = 'YXZ';
				return { shoulder, elbow: add(shoulder, shape.outer[k], 0, 0, side * 0.23) };
			});
			this.group.add(root);
			return { shape, root, neck, head, lower, brows, tail, folded, wings };
		});
		this.flock.ducks.forEach((duck, i) => this.draw(duck, this.models[i]));
	}

	/** held: the buoy being dragged right now, which makes a duck it runs into angry. */
	update(
		t: number,
		dt: number,
		boat: Boat,
		avoid: Point[],
		splash: Splash,
		held: Point | null = null
	) {
		this.time = t;
		this.flock.update(t, dt, boat, avoid, splash, held);
		for (let i = 0; i < this.models.length; i++) this.draw(this.flock.ducks[i], this.models[i]);
	}

	/** Puts one of them anywhere at all, instead of letting the flock decide. */
	set(i: number, duck: Partial<Duck>, t: number) {
		this.time = t;
		this.draw(
			{ ...this.flock.ducks[i], anger: 0, dip: 0, bank: 0, shake: 0, ...duck },
			this.models[i]
		);
	}

	private draw(duck: Duck, model: Model) {
		const { root, neck, head, lower, brows, tail, folded, wings, shape } = model;
		const { x, z, heading, anger } = duck;
		const c = Math.cos(heading) * 0.4;
		const s = Math.sin(heading) * 0.4;
		const t = this.time;
		let pitch = Math.atan2(wave(x + c, z + s, t) - wave(x - c, z - s, t), 0.8);
		let roll = -Math.atan2(wave(x - s, z + c, t) - wave(x + s, z - c, t), 0.8);
		let air = 0;
		if (duck.state === 'fly') {
			const u = Math.min(1, duck.age / duck.duration);
			// Nose up to climb and again to brake, level with the water at both ends.
			air = smooth(Math.min(u, 1 - u) / 0.12);
			pitch = pitch * (1 - air) + (u < 0.25 ? 0.34 : u > 0.75 ? 0.26 : 0.05) * air;
			roll = roll * (1 - air) + duck.bank;
		}
		pitch -= duck.dip * 0.22 + anger * 0.1;
		root.position.set(x, duck.y - 0.01, z);
		root.rotation.set(roll, -heading, pitch);

		// Head down to dabble; low and thrust forward when cross; stretched out in flight.
		neck.position.set(
			NECK.x + anger * 0.035 + air * 0.035,
			NECK.y - anger * 0.02 - duck.dip * 0.05,
			0
		);
		neck.rotation.z = -duck.dip * 1.5 - anger * 0.45 - air * 0.4;
		head.geometry = anger > 0.4 ? shape.cross : shape.head;
		brows.visible = anger > 0.4;
		lower.rotation.z = -anger * Math.abs(Math.sin(duck.age * 14)) * 0.6;
		tail.rotation.y = duck.shake * 0.6;

		const open = duck.spread > 0.2;
		folded.visible = !open;
		const rest = 1 - duck.spread;
		// Held a little raised while gliding.
		const lift = 0.15 + duck.flap * 0.85 + duck.glide * 0.12 + anger * 0.35;
		const bend = duck.follow * 0.55 - duck.glide * 0.05;
		for (let k = 0; k < 2; k++) {
			const side = k ? 1 : -1;
			const { shoulder, elbow } = wings[k];
			shoulder.visible = open;
			// Positive x rotation tips +z downwards, so the two sides are opposites.
			shoulder.rotation.set(-side * lift, -side * rest * 1.1, 0);
			shoulder.scale.z = 0.5 + 0.5 * duck.spread;
			elbow.rotation.set(-side * bend, -side * rest * 0.7, 0);
		}
	}

	/** Returns true if there was a duck to poke. It takes off. */
	poke(at: Point) {
		const duck = this.flock.ducks.find((d) => d.state === 'paddle' && gap(d, at) < 0.6);
		if (duck) duck.nerves = 0.01;
		return !!duck;
	}

	/** How many are in a temper right now. */
	cross() {
		return this.flock.ducks.filter((d) => d.state === 'angry').length;
	}

	spots(): DuckSpot[] {
		return this.flock.ducks.map((d) => ({ x: d.x, y: d.y + 0.25, z: d.z, r: 0.4 }));
	}
}
