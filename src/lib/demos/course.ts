/**
 * The brain of the little boat. It starts out knowing only where its goals are. LiDAR tells it that something is
 * there, the camera tells it what, and every discovery means planning again: A* for the route, smoothed into a curve,
 * which the boat follows by steering at a point a little way ahead. Distances are in metres.
 */
export interface Vec {
	x: number;
	y: number;
}

export type Colour = 'red' | 'green' | 'yellow';

export interface Buoy extends Vec {
	id: number;
	colour: Colour;
}

export const WORLD = { w: 26, h: 16 };
export const LIDAR_RANGE = 11;
export const CAMERA_RANGE = 6;
export const CAMERA_FOV = (86 * Math.PI) / 180;
/** Closer than this and two buoys touch. */
const APART = 0.95;
/** Closer than this and the hulls touch. */
export const TOUCH = 0.77;
/** How long it stays cross after being hit, in seconds. */
export const TEMPER = 2.4;
/** This many hits in a row are too many. Then it takes this long to pull itself together again. */
const LIMIT = 4;
export const BREAK = 5.5;
/** The planner keeps this far away whenever it can. */
const CLEAR = 1.75;
const GRID = 0.5;
const MARGIN = 1;

export const inside = (p: Vec) => p.x >= 0 && p.y >= 0 && p.x <= WORLD.w && p.y <= WORLD.h;
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Radius of a buoy as the sensors see it. */
const WIDTH = 0.34;
/** Radius of what it hides: its base, and for noticing something a bit more, to be on the safe side. */
const SHADE = 0.46;
const MARGIN_OF_ERROR = 0.14;

/** How far one ray gets before it runs into a buoy, up to `range`. */
export function castRay(from: Vec, bearing: number, buoys: Vec[], range: number, radius = SHADE) {
	const c = Math.cos(bearing);
	const s = Math.sin(bearing);
	let reach = range;
	for (const b of buoys) {
		const along = (b.x - from.x) * c + (b.y - from.y) * s;
		const aside = (b.y - from.y) * c - (b.x - from.x) * s;
		if (along <= 0 || Math.abs(aside) >= radius) continue;
		reach = Math.min(reach, Math.max(0, along - Math.sqrt(radius * radius - aside * aside)));
	}
	return reach;
}

/**
 * Whether enough of a buoy sticks out from behind the others to be noticed: half of it has to be in the clear,
 * but right in front of the boat any glimpse will do.
 */
function inSight(from: Vec, b: Buoy, buoys: Buoy[]) {
	const away = dist(from, b);
	const middle = Math.atan2(b.y - from.y, b.x - from.x);
	const half = Math.asin(Math.min(1, WIDTH / Math.max(away, WIDTH)));
	const others = buoys.filter((o) => o !== b && o.id !== b.id);
	const near = away < 2.6;
	const shade = near ? WIDTH : SHADE + MARGIN_OF_ERROR;
	let hits = 0;
	for (let i = -3; i <= 3; i++)
		if (castRay(from, middle + (half * i) / 3.5, others, away, shade) >= away - WIDTH) hits++;
	return hits > (near ? 0 : 3);
}

/** How much room there is around the straight line from a to b. */
function room(a: Vec, b: Vec, obstacles: Vec[]) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const len2 = dx * dx + dy * dy || 1;
	let least = Infinity;
	for (const o of obstacles) {
		const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / len2));
		least = Math.min(least, Math.hypot(a.x + dx * t - o.x, a.y + dy * t - o.y));
	}
	return least;
}

/** A* on an 8-connected grid, then pulled tight and rounded off. Null when there is no way through. */
export function findRoute(from: Vec, to: Vec, obstacles: Vec[]): Vec[] | null {
	const cols = Math.round(WORLD.w / GRID) + 1;
	const rows = Math.round(WORLD.h / GRID) + 1;
	const at = (i: number): Vec => ({ x: (i % cols) * GRID, y: Math.floor(i / cols) * GRID });
	const cell = (p: Vec) =>
		Math.round(Math.min(WORLD.h, Math.max(0, p.y)) / GRID) * cols +
		Math.round(Math.min(WORLD.w, Math.max(0, p.x)) / GRID);
	const start = cell(from);
	const end = cell(to);

	// Something may already be too close for comfort. Then any step that doesn't get closer still is allowed.
	let close = TOUCH + 0.2;
	for (const o of obstacles) close = Math.min(close, dist(from, o));

	const price = new Float64Array(cols * rows);
	for (let i = 0; i < price.length; i++) {
		const p = at(i);
		let near = Infinity;
		for (const o of obstacles) near = Math.min(near, dist(p, o));
		if (near < TOUCH + 0.2) price[i] = near > close && dist(p, from) < 1.5 ? 40 : Infinity;
		else price[i] = near < CLEAR ? 1 + (CLEAR - near) * 9 : 1;
		if (p.x < MARGIN || p.y < MARGIN || p.x > WORLD.w - MARGIN || p.y > WORLD.h - MARGIN)
			price[i] += 6;
	}
	price[start] = 1;

	const cost = new Float64Array(cols * rows).fill(Infinity);
	const guess = new Float64Array(cols * rows).fill(Infinity);
	const came = new Int32Array(cols * rows).fill(-1);
	const open = new Set([start]);
	cost[start] = 0;
	guess[start] = 0;
	while (open.size) {
		let here = -1;
		for (const i of open) if (here < 0 || guess[i] < guess[here]) here = i;
		if (here === end) break;
		open.delete(here);
		const cx = here % cols;
		const cy = Math.floor(here / cols);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				const x = cx + dx;
				const y = cy + dy;
				if ((!dx && !dy) || x < 0 || y < 0 || x >= cols || y >= rows) continue;
				const next = y * cols + x;
				const total = cost[here] + Math.hypot(dx, dy) * price[next];
				if (total < cost[next]) {
					cost[next] = total;
					guess[next] = total + dist(at(next), at(end)) / GRID;
					came[next] = here;
					open.add(next);
				}
			}
		}
	}
	if (cost[end] === Infinity) return null;

	const raw: Vec[] = [];
	for (let i = end; i >= 0; i = came[i]) raw.unshift(at(i));
	raw[0] = { x: from.x, y: from.y };
	raw[raw.length - 1] = { x: to.x, y: to.y };

	// Skip every point that a straight line can do without, as long as it keeps as much room.
	const tight = [raw[0]];
	for (let i = 0; i < raw.length - 1;) {
		let j = raw.length - 1;
		for (; j > i + 1; j--) {
			let had = CLEAR;
			for (let k = i; k < j; k++) had = Math.min(had, room(raw[k], raw[k + 1], obstacles));
			if (room(raw[i], raw[j], obstacles) >= had - 0.02) break;
		}
		tight.push(raw[j]);
		i = j;
	}

	// Evenly spaced points, then rounded corners.
	const step = 0.3;
	let path = [tight[0]];
	for (let i = 1; i < tight.length; i++) {
		const a = tight[i - 1];
		const n = Math.max(1, Math.round(dist(a, tight[i]) / step));
		for (let k = 1; k <= n; k++) {
			path.push({ x: a.x + ((tight[i].x - a.x) * k) / n, y: a.y + ((tight[i].y - a.y) * k) / n });
		}
	}
	for (let pass = 0; pass < 14; pass++) {
		path = path.map((p, i) => {
			const a = path[i - 1];
			const b = path[i + 1];
			return a && b ? { x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4 } : p;
		});
	}
	return path;
}

/**
 * The held buoy goes from where it was to where the hand wants it and shoves the others out of its way, and they shove
 * each other. If something is jammed against the edge, the held one has to give. Returns the ones that moved.
 */
export function jostle(buoys: Buoy[], held: Buoy, from: Vec): Buoy[] {
	const to = { x: held.x, y: held.y };
	const before = new Map(buoys.map((b) => [b, { x: b.x, y: b.y }]));
	const edge = (b: Buoy) => {
		b.x = Math.min(WORLD.w - 1, Math.max(1, b.x));
		b.y = Math.min(WORLD.h - 1, Math.max(1, b.y));
	};
	// Short steps, so that a quick swipe can't jump over anything.
	const steps = Math.max(1, Math.ceil(dist(from, to) / 0.3));
	for (let step = 1; step <= steps; step++) {
		held.x = from.x + ((to.x - from.x) * step) / steps;
		held.y = from.y + ((to.y - from.y) * step) / steps;
		for (let pass = 0; pass < 12; pass++) {
			let touching = false;
			for (let i = 0; i < buoys.length; i++) {
				for (let j = i + 1; j < buoys.length; j++) {
					const a = buoys[i];
					const b = buoys[j];
					const away = dist(a, b);
					if (away >= APART - 0.001) continue;
					touching = true;
					const nx = away > 0.001 ? (b.x - a.x) / away : 1;
					const ny = away > 0.001 ? (b.y - a.y) / away : 0;
					// The hand is stronger, except in the last passes.
					const share = pass > 7 ? 0.5 : a === held ? 0 : b === held ? 1 : 0.5;
					a.x -= nx * (APART - away) * share;
					a.y -= ny * (APART - away) * share;
					b.x += nx * (APART - away) * (1 - share);
					b.y += ny * (APART - away) * (1 - share);
					edge(a);
					edge(b);
				}
			}
			if (!touching) break;
		}
	}
	return buoys.filter((b) => b !== held && dist(b, before.get(b)!) > 0.0005);
}

type Random = () => number;

/** How fast it goes on a straight line, in metres a second. */
export const CRUISE = 2.025;

/** The middle of each gate, in order, for a boat that starts on the left. Each one is a goal. */
const LAYOUTS: Vec[][] = [
	// A steep zigzag
	[
		{ x: 10.6, y: 4.6 },
		{ x: 14.8, y: 11.4 },
		{ x: 18.9, y: 4.6 },
		{ x: 22.8, y: 11 }
	],
	// A spiral that ends in the middle
	[
		{ x: 19.4, y: 3.6 },
		{ x: 21.8, y: 11 },
		{ x: 11.6, y: 12.4 },
		{ x: 14.6, y: 7.9 }
	],
	// A figure eight that crosses its own path
	[
		{ x: 13.4, y: 8 },
		{ x: 19.6, y: 12 },
		{ x: 21.6, y: 4.6 },
		{ x: 8.6, y: 12 }
	],
	// All the way out, and back through the middle
	[
		{ x: 22, y: 11.4 },
		{ x: 20.2, y: 4 },
		{ x: 13.6, y: 7.6 },
		{ x: 8, y: 3.8 }
	],
	// Back and forth between the ends
	[
		{ x: 21.6, y: 4.4 },
		{ x: 14.8, y: 8.2 },
		{ x: 8.4, y: 12 },
		{ x: 21.4, y: 12 }
	]
];
/** Together with the gates. Any more and there is hardly any water left. */
const CROWD = 17;

/**
 * Red and green gates to steer through one after the other. Something yellow sits right in the way between them, and
 * more of it is scattered over whatever water is left.
 */
export function makeCourse(home: Vec, random: Random = Math.random) {
	for (let attempt = 0; ; attempt++) {
		const flip = random() < 0.5;
		const gates = LAYOUTS[Math.floor(random() * LAYOUTS.length)].map((g) => ({
			x: g.x + (random() - 0.5) * 1.4,
			y: (flip ? WORLD.h - g.y : g.y) + (random() - 0.5) * 1.2
		}));
		const buoys: Omit<Buoy, 'id'>[] = [];
		gates.forEach((g, i) => {
			const a = gates[i - 1] ?? home;
			const b = gates[i + 1] ?? g;
			const way = Math.atan2(b.y - a.y, b.x - a.x);
			const half = 2 + random() * 0.25;
			const side = { x: Math.sin(way) * half, y: -Math.cos(way) * half };
			buoys.push({ colour: 'red', x: g.x + side.x, y: g.y + side.y });
			buoys.push({ colour: 'green', x: g.x - side.x, y: g.y - side.y });
		});
		gates.forEach((g, i) => {
			const a = gates[i - 1] ?? home;
			const along = 0.42 + random() * 0.16;
			const off = (random() - 0.5) * 0.8;
			const long = dist(a, g);
			const p = {
				x: a.x + (g.x - a.x) * along - ((g.y - a.y) / long) * off,
				y: a.y + (g.y - a.y) * along + ((g.x - a.x) / long) * off
			};
			if (dist(p, home) > 3.2 && [...buoys, ...gates].every((q) => dist(p, q) > 2.3))
				buoys.push({ colour: 'yellow', ...p });
		});
		for (let tries = 0; tries < 60 && buoys.length < CROWD; tries++) {
			const p = { x: 1.6 + random() * (WORLD.w - 3.2), y: 1.6 + random() * (WORLD.h - 3.2) };
			if (dist(p, home) > 3.2 && [...buoys, ...gates].every((q) => dist(p, q) > 2.5))
				buoys.push({ colour: 'yellow', ...p });
		}
		const goals = gates;
		const fine =
			buoys.every(
				(b, i) =>
					b.x > 1 &&
					b.y > 1 &&
					b.x < WORLD.w - 1 &&
					b.y < WORLD.h - 1 &&
					dist(b, home) > 2.4 &&
					goals.every((g) => dist(b, g) > 1.9) &&
					buoys.every((c, j) => i === j || dist(b, c) > 2)
			) && goals.every((g, i) => findRoute(goals[i - 1] ?? home, g, buoys));
		if (fine || attempt > 200) return { buoys, goals };
	}
}

export interface Known extends Vec {
	/** Null until the camera has had a look: LiDAR alone can't tell what something is. */
	colour: Colour | null;
}

export type State = 'waiting' | 'sailing' | 'blocked' | 'done';

export class Boat {
	x: number;
	y: number;
	heading = 0;
	speed = 0;
	state: State = 'waiting';
	target = 0;
	time = 0;
	known = new Map<number, Known>();
	route: Vec[] = [];
	/** Where it has actually been. */
	trail: Vec[] = [];
	/** Seconds until it has calmed down. */
	anger = 0;
	/** Seconds until it is in one piece again. */
	broken = 0;
	private hits = 0;
	private sinceHit = 0;
	private shove: Vec = { x: 0, y: 0 };
	private culprit: Vec | null = null;
	private retry = 0;

	constructor(private home: Vec) {
		this.x = home.x;
		this.y = home.y;
	}

	reset() {
		Object.assign(this, {
			...this.home,
			heading: 0,
			speed: 0,
			state: 'waiting',
			target: 0,
			time: 0,
			anger: 0,
			broken: 0,
			hits: 0,
			shove: { x: 0, y: 0 },
			culprit: null
		});
		this.known.clear();
		this.route = [];
		this.trail = [];
	}

	go() {
		this.reset();
		this.state = 'sailing';
	}

	/** A buoy was moved or taken away, so what the boat remembers about it is wrong. */
	forget(id: number) {
		if (this.known.delete(id)) this.route = [];
	}

	/** Somebody ran a buoy into it. */
	bump(by: Vec) {
		if (this.broken) return;
		// Leaning on it keeps it cross, but it is only knocked back once.
		if (this.anger < TEMPER - 0.5) {
			const away = dist(this, by);
			const x = away > 0.05 ? (this.x - by.x) / away : -Math.cos(this.heading);
			const y = away > 0.05 ? (this.y - by.y) / away : -Math.sin(this.heading);
			this.shove = { x: x * 6, y: y * 6 };
			this.anger = TEMPER;
			this.hits = this.sinceHit < 7 ? this.hits + 1 : 1;
			this.sinceHit = 0;
			if (this.hits >= LIMIT) {
				this.hits = this.anger = 0;
				this.broken = BREAK;
			}
		}
		this.culprit = by;
		this.speed = 0;
		this.route = [];
	}

	/** Slides back, glares at whatever hit it, then gets on with things. */
	private sulk(dt: number, buoys: Buoy[]) {
		this.anger = Math.max(0, this.anger - dt);
		this.x += this.shove.x * dt;
		this.y += this.shove.y * dt;
		this.shove.x *= Math.exp(-dt * 5);
		this.shove.y *= Math.exp(-dt * 5);
		for (const b of buoys) {
			const away = dist(this, b);
			const short = TOUCH + 0.3 - away;
			if (short <= 0 || away < 0.01) continue;
			const k = (short * (1 - Math.exp(-dt * 18))) / away;
			this.x += (this.x - b.x) * k;
			this.y += (this.y - b.y) * k;
		}
		this.x = Math.min(WORLD.w - 0.8, Math.max(0.8, this.x));
		this.y = Math.min(WORLD.h - 0.8, Math.max(0.8, this.y));
		this.speed = 0;
		if (this.culprit && !this.broken) {
			const turn = wrap(
				Math.atan2(this.culprit.y - this.y, this.culprit.x - this.x) - this.heading
			);
			this.heading = wrap(this.heading + turn * (1 - Math.exp(-dt * 7)));
		}
		if (!this.anger && !this.broken) this.culprit = null;
	}

	canSee(b: Buoy, buoys: Buoy[], heading = this.heading) {
		const away = dist(this, b);
		const angle = Math.abs(wrap(Math.atan2(b.y - this.y, b.x - this.x) - heading));
		return away <= CAMERA_RANGE && angle <= CAMERA_FOV / 2 && inSight(this, b, buoys);
	}

	/** Returns true when something new turned up. */
	private sense(buoys: Buoy[]) {
		let news = false;
		for (const b of buoys) {
			const known = this.known.get(b.id);
			const seen = !known?.colour && this.canSee(b, buoys);
			if (!known && (seen || (dist(this, b) <= LIDAR_RANGE && inSight(this, b, buoys)))) {
				this.known.set(b.id, { x: b.x, y: b.y, colour: seen ? b.colour : null });
				news = true;
			} else if (known && !known.colour && seen) known.colour = b.colour;
		}
		return news;
	}

	step(dt: number, buoys: Buoy[], goals: Vec[]) {
		this.sinceHit += dt;
		const cross = this.anger > 0 || this.broken > 0;
		this.broken = Math.max(0, this.broken - dt);
		if (cross) this.sulk(dt, buoys);
		if (this.state !== 'sailing' && this.state !== 'blocked') return;
		this.time += dt;
		const last = this.trail[this.trail.length - 1];
		if (!last || dist(this, last) > 0.25) this.trail.push({ x: this.x, y: this.y });
		const news = this.sense(buoys);
		if (cross) return void (this.route = []);
		const goal = goals[this.target];
		if (!goal) {
			this.state = 'done';
			this.speed = 0;
			this.route = [];
			return;
		}
		if (dist(this, goal) < 0.7) {
			this.target++;
			this.route = [];
			return;
		}

		const obstacles = [...this.known.values()];
		// Stuck: have another look a few times a second, in case something has moved.
		this.retry -= dt;
		const look = this.state !== 'blocked' || this.retry <= 0;
		if (news || (!this.route.length && look)) {
			this.retry = 0.2;
			const route = findRoute(this, goal, obstacles);
			this.state = route ? 'sailing' : 'blocked';
			this.route = route ?? [];
		}
		if (this.state === 'blocked') {
			this.speed *= Math.exp(-dt * 3);
			return;
		}

		// Drop the part of the route that is behind, then steer at a point a little way ahead along the rest.
		let nearest = 0;
		for (let i = 1; i < Math.min(this.route.length, 20); i++) {
			if (dist(this, this.route[i]) < dist(this, this.route[nearest])) nearest = i;
		}
		this.route.splice(0, nearest);
		const ahead = this.route.find((p) => dist(this, p) > 1.1) ?? goal;
		const turn = wrap(Math.atan2(ahead.y - this.y, ahead.x - this.x) - this.heading);
		const rate = 2.6;
		this.heading = wrap(this.heading + Math.max(-rate * dt, Math.min(rate * dt, turn * 6 * dt)));
		const cruise =
			CRUISE * Math.max(0.15, Math.cos(turn)) * Math.min(1, 0.35 + dist(this, goal) / 3);
		this.speed += (cruise - this.speed) * (1 - Math.exp(-dt * 2.4));
		this.x += Math.cos(this.heading) * this.speed * dt;
		this.y += Math.sin(this.heading) * this.speed * dt;
	}
}
