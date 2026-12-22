/**
 * Beacon's relay rules in a small town. People walk around with their phones, a phone that has a message gives it to
 * everyone in Bluetooth range, and the first one to reach the cell tower uploads it. Nothing here draws anything.
 */
export interface Spot {
	x: number;
	y: number;
}

/** A message on somebody's phone, and how it got there. */
export interface Copy {
	hops: number;
	from: Person | null;
	/** Where the two of them were when it was passed on. */
	gave: Spot;
	got: Spot;
	/** Where its owner has walked with it. */ path: Spot[];
	/** How much of the path of `from` was before they passed it on. */ left: number;
}

export interface Person extends Spot {
	id: number;
	/** The crossing they come from and the one they are walking to. */
	a: [number, number];
	b: [number, number];
	t: number;
	speed: number;
	/** 1 when walking right, -1 when walking left. */
	facing: number;
	walked: number;
	held: boolean;
	copy: Copy | null;
	/** Seconds until their phone looks around again. */
	wait: number;
	/** Seconds since they got the message, and since they heard that it arrived. */
	since: number;
	told: number;
}

/** A message on its way from one phone to another. */
export interface Flight {
	from: Person;
	to: Person;
	t: number;
}

export type Happening =
	| { kind: 'ring'; at: Person }
	| { kind: 'pass'; to: Person; hops: number }
	| { kind: 'sent'; by: Person };

/** From one crossing to the next. */
export const BLOCK = 165;
export const ROAD = 54;
export const RANGE = 146;
export const COVER = 176;
export const MAX_HOPS = 10;
const FLY = 0.42;

/** The same numbers every time for the same seed. */
export function dice(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export class Town {
	people: Person[] = [];
	flights: Flight[] = [];
	tower: Spot;
	sender: Person | null = null;
	/** Whoever got the message to the tower, and everyone it went through before them. */
	route: Person[] = [];
	/** Seconds since it arrived. */
	done = -1;
	readonly w: number;
	readonly h: number;

	constructor(
		readonly cols: number,
		readonly rows: number,
		private random: () => number = Math.random
	) {
		this.w = cols * BLOCK;
		this.h = rows * BLOCK;
		const wide = cols > rows;
		this.tower = wide
			? { x: this.w - BLOCK * 1.02, y: BLOCK * 1.18 }
			: { x: this.w - BLOCK * 1.02, y: BLOCK * 0.86 };
		const many = Math.round(cols * rows * 0.9);
		for (let id = 0; id < many; id++) {
			// Spread out, one in every stretch of the town.
			const n = Math.floor(((id + 0.5) / many) * cols * rows);
			const a: [number, number] = [Math.floor(n / rows), n % rows];
			const p: Person = {
				id,
				x: 0,
				y: 0,
				a,
				b: a,
				t: random(),
				speed: 30 + random() * 18,
				facing: 1,
				walked: random() * 100,
				held: false,
				copy: null,
				wait: 0,
				since: 0,
				told: -1
			};
			p.b = this.next(p);
			Object.assign(p, this.target(p));
			this.people.push(p);
		}
	}

	online = (p: Spot) => apart(p, this.tower) <= COVER;

	get carriers() {
		return this.people.filter((p) => p.copy);
	}

	private next(p: Person): [number, number] {
		const [x, y] = p.b;
		const ways = [
			[x + 1, y],
			[x - 1, y],
			[x, y + 1],
			[x, y - 1]
		].filter(([i, j]) => i >= 0 && j >= 0 && i < this.cols && j < this.rows) as [number, number][];
		// Nobody turns round in the middle of a street.
		const on = ways.filter(([i, j]) => i !== p.a[0] || j !== p.a[1]);
		const from = on.length ? on : ways;
		// Somebody who carries an SOS mostly heads for where there is signal.
		if (p.copy && this.done < 0 && this.random() < 0.75) {
			const far = ([i, j]: [number, number]) =>
				apart({ x: (i + 0.5) * BLOCK, y: (j + 0.5) * BLOCK }, this.tower);
			return from.reduce((a, b) => (far(b) < far(a) ? b : a));
		}
		return from[Math.floor(this.random() * from.length)];
	}

	/** On the pavement, on the right hand side. */
	private target({ a, b, t }: Person): Spot {
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		const side = ROAD / 2 - 2;
		return {
			x: (a[0] + 0.5 + dx * t) * BLOCK - dy * side,
			y: (a[1] + 0.5 + dy * t) * BLOCK + dx * side
		};
	}

	/** The person it would take longest to reach the tower from. */
	farthest() {
		return this.people.reduce((a, b) => (apart(b, this.tower) > apart(a, this.tower) ? b : a));
	}

	send(p: Person) {
		this.clear();
		this.sender = p;
		p.copy = {
			hops: 0,
			from: null,
			gave: { x: p.x, y: p.y },
			got: { x: p.x, y: p.y },
			path: [],
			left: 0
		};
		p.since = 0;
		p.wait = 0.7;
	}

	clear() {
		for (const p of this.people) {
			p.copy = null;
			p.told = -1;
		}
		this.flights = [];
		this.route = [];
		this.sender = null;
		this.done = -1;
	}

	/** Puts somebody who was picked up back on the nearest street. */
	drop(p: Person) {
		p.held = false;
		const i = Math.max(0, Math.min(this.cols - 1, Math.round(p.x / BLOCK - 0.5)));
		const j = Math.max(0, Math.min(this.rows - 1, Math.round(p.y / BLOCK - 0.5)));
		const dx = p.x - (i + 0.5) * BLOCK;
		const dy = p.y - (j + 0.5) * BLOCK;
		const along = Math.abs(dx) > Math.abs(dy);
		let to: [number, number] = along ? [i + Math.sign(dx), j] : [i, j + Math.sign(dy)];
		p.t = Math.min(0.95, Math.abs(along ? dx : dy) / BLOCK);
		if (to[0] < 0 || to[1] < 0 || to[0] >= this.cols || to[1] >= this.rows) {
			to = along ? [i - Math.sign(dx), j] : [i, j - Math.sign(dy)];
			p.t = 0;
		}
		p.a = [i, j];
		p.b = to;
	}

	step(dt: number): Happening[] {
		const out: Happening[] = [];
		for (const p of this.people) {
			p.since += dt;
			if (p.held) continue;
			p.t += (p.speed * dt) / BLOCK;
			p.walked += p.speed * dt;
			if (p.t >= 1) {
				const next = this.next(p);
				p.a = p.b;
				p.b = next;
				p.t = 0;
			}
			const to = this.target(p);
			// Corners are cut a little, and somebody who was put down walks back to the street.
			const k = 1 - Math.exp(-dt * 5);
			const dx = (to.x - p.x) * k;
			if (Math.abs(dx) > 0.05) p.facing = Math.sign(dx);
			p.x += dx;
			p.y += (to.y - p.y) * k;
		}
		if (this.done < 0)
			for (const p of this.people) {
				if (!p.copy) continue;
				const end = p.copy.path.at(-1) ?? p.copy.got;
				if (apart(end, p) > 9) p.copy.path.push({ x: p.x, y: p.y });
			}
		if (this.done >= 0) {
			this.done += dt;
			// The answer goes back the way the message came.
			for (const p of this.people) {
				if (!p.copy) continue;
				const far = this.route.indexOf(p);
				const after = far >= 0 ? (this.route.length - 1 - far) * 0.22 : 0.5 + (p.id % 5) * 0.16;
				if (p.told < 0 && this.done > 0.9 + after) p.told = 0;
				if (p.told >= 0) p.told += dt;
			}
			return out;
		}
		if (!this.sender) return out;

		for (const f of this.flights) f.t += dt / FLY;
		for (const { from, to } of this.flights.filter((f) => f.t >= 1)) {
			if (to.copy || !from.copy) continue;
			to.copy = {
				hops: from.copy.hops + 1,
				from,
				gave: { x: from.x, y: from.y },
				got: { x: to.x, y: to.y },
				path: [],
				left: from.copy.path.length
			};
			to.since = 0;
			to.wait = 0.45;
			out.push({ kind: 'pass', to, hops: to.copy.hops });
		}
		this.flights = this.flights.filter((f) => f.t < 1);

		for (const p of this.people) {
			if (!p.copy) continue;
			if (this.online(p) && p.since > 0.35) {
				for (let at: Person | null = p; at; at = at.copy!.from) this.route.unshift(at);
				this.done = 0;
				this.flights = [];
				out.push({ kind: 'sent', by: p });
				return out;
			}
			p.wait -= dt;
			if (p.wait > 0) continue;
			p.wait = 1.1;
			if (p.copy.hops >= MAX_HOPS) continue;
			out.push({ kind: 'ring', at: p });
			for (const to of this.people) {
				if (to.copy || apart(p, to) > RANGE || this.flights.some((f) => f.to === to)) continue;
				this.flights.push({ from: p, to, t: 0 });
			}
		}
		return out;
	}
}
