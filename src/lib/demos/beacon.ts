/**
 * Beacon's relay rules in a small town. A tornado takes down every cell tower, and one of them lands on somebody. Their
 * phone gives the SOS to everyone in Bluetooth range and those pass it on, until one of them is close to the firehouse,
 * which is part of the same mesh. Then a firetruck comes out. A few people have a route and a pace that make them pass each other at the right
 * moment, so it always works out, but nobody waits for anything. Nothing here draws anything.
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
	/** Doesn't walk any more. */
	hurt: boolean;
	/** Seconds since that happened, or -1. */
	fell: number;
	/** Their part in the story: a walk through town, and how far along it they are. */
	walk: Walk | null;
	/** Seconds since they got the message, and since they heard that it arrived. */
	since: number;
	told: number;
}

interface Walk {
	line: Spot[];
	pace: number;
	far: number;
}

export interface Tower extends Spot {
	up: boolean;
	/** Seconds since it went down or came back. */
	since: number;
	/** How far its signal reaches right now. */
	r: number;
	/** Which way it falls. */
	falls: Spot;
}

export interface Truck extends Spot {
	angle: number;
	/** The streets it still has to follow. */
	path: Spot[];
	speed: number;
	/** Seconds since it pulled up, or -1. */
	there: number;
}

/** A message on its way from one phone to another. */
export interface Flight {
	from: Person;
	to: Person;
	t: number;
}

export type Happening =
	| { kind: 'ring'; at: Spot }
	| { kind: 'pass'; to: Person; hops: number }
	| { kind: 'sent'; by: Person }
	| { kind: 'storm' }
	| { kind: 'down' }
	| { kind: 'hurt'; who: Person }
	| { kind: 'there' };

/** Part of the mesh like any phone, with a firetruck in it. */
export interface House extends Spot {
	/** How far it reaches right now. */
	r: number;
	/** Seconds until it looks around again. */
	wait: number;
}

/** From one crossing to the next. */
export const BLOCK = 165;
export const ROAD = 54;
export const RANGE = 118;
export const COVER = 176;
export const MAX_HOPS = 10;
const FLY = 0.42;
/** With every tower working there is signal everywhere. */
const EVERYWHERE = 760;
/** When things happen, in seconds from the start. */
const STORM = 1.4;
/** The tornado comes into the picture a little after the rain starts. */
const APPEARS = 2.6;
const FIRST = 6.4;
const SECOND = 9.8;
/** How long a tower takes to hit the ground. */
export const CRASH = 0.9;
const HURT = 13.8;
/** How long before their phone starts sending. */
const PAUSE = 2.6;
/** When the SOS goes out for the first time. */
const START = HURT + PAUSE;
/** Seconds from the message to the firetruck leaving, and how long the door takes to open before that. */
export const LEAVES = 3.8;
export const OPENS = 1.3;
/** An easy pace, in units a second. */
const STROLL = 38;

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

/** Rounds off a line, and keeps its ends. */
export function smooth(line: Spot[], times = 3): Spot[] {
	let now = line;
	for (let k = 0; k < times; k++)
		now = now.map((p, i) =>
			i && i < now.length - 1
				? {
						x: (now[i - 1].x + p.x * 2 + now[i + 1].x) / 4,
						y: (now[i - 1].y + p.y * 2 + now[i + 1].y) / 4
					}
				: p
		);
	return now;
}

export class Town {
	people: Person[] = [];
	flights: Flight[] = [];
	towers: Tower[];
	house: House;
	/** What got the message: the firehouse, or a tower that somebody fixed. */
	goal: Spot | null = null;
	truck: Truck | null = null;
	/** Where the first tower lands on somebody, and where the others wait. */
	private scene: {
		hit: Spot;
		walks: { line: [number, number][]; pace: number; at: Spot; when: number }[];
	};
	/** Who it lands on. */
	private victim: Person | null = null;
	/** Seconds into the story, or -1 when it isn't being told. */
	clock = -1;
	/** How bad the weather is, from 0 to 1. */
	gloom = 0;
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
		// All in the middle of blocks, and not in the river.
		const wide = cols > rows;
		const spots = wide
			? [
					[1, 1],
					[cols > 5 ? 4 : 3, 2]
				]
			: [
					[1, 3],
					[1, 1]
				];
		this.house = { x: (cols - 1) * BLOCK, y: BLOCK, r: 0, wait: 0 };
		this.towers = spots.map(([x, y], i) => ({
			x: x * BLOCK,
			y: y * BLOCK,
			up: true,
			since: 9,
			r: EVERYWHERE,
			// The first one comes down across the street in front of it.
			falls: i ? { x: wide ? 1 : -1, y: 0 } : { x: 0, y: 1 }
		}));
		const side = ROAD / 2 - 2;
		const [first] = this.towers;
		this.scene = {
			hit: { x: first.x + 9, y: first.y + BLOCK / 2 - side },
			walks: !wide
				? [
						// Straight up the street, while somebody else goes along the next one.
						{
							line: [
								[107, 1500],
								[107, -500]
							],
							pace: 38,
							at: { x: 107, y: 575 },
							when: START
						},
						{
							line: [
								[-900, 437],
								[1100, 437]
							],
							pace: 40,
							at: { x: 60, y: 437 },
							when: START + 2.4
						},
						{
							line: [
								[1100, 387],
								[272, 387],
								[272, 272],
								[1100, 272]
							],
							pace: 36,
							at: { x: 272, y: 387 },
							when: START + 5.2
						},
						{
							line: [
								[1400, 222],
								[-300, 222]
							],
							pace: 34,
							at: { x: 372, y: 222 },
							when: START + 8.6
						}
					]
				: cols < 6
					? [
							{
								line: [
									[272, 1100],
									[272, 272],
									[387, 272],
									[387, 1200]
								],
								pace: 38,
								at: { x: 272, y: 285 },
								when: START
							},
							{
								line: [
									[437, 1300],
									[437, 272],
									[1500, 272]
								],
								pace: 38,
								at: { x: 437, y: 335 },
								when: START + 2.6
							},
							{
								line: [
									[1500, 222],
									[-300, 222]
								],
								pace: 34,
								at: { x: 548, y: 222 },
								when: START + 4.8
							}
						]
					: [
							// Up the street, along past the river, and off to the south.
							{
								line: [
									[272, 1100],
									[272, 272],
									[552, 272],
									[552, 1300]
								],
								pace: 40,
								at: { x: 272, y: 285 },
								when: START
							},
							// Over the last bridge and up.
							{
								line: [
									[-300, 437],
									[602, 437],
									[602, -400]
								],
								pace: 36,
								at: { x: 602, y: 245 },
								when: START + 5.8
							},
							// Along the next street, where one comes round a corner and one from the other side.
							{
								line: [
									[387, -1200],
									[387, 107],
									[1500, 107]
								],
								pace: 42,
								at: { x: 486, y: 107 },
								when: START + 9.1
							},
							{
								line: [
									[717, -1200],
									[717, 107],
									[1500, 107]
								],
								pace: 36,
								at: { x: 717, y: 92 },
								when: START + 11.8
							},
							{
								line: [
									[1900, 57],
									[-300, 57]
								],
								pace: 34,
								at: { x: 866, y: 57 },
								when: START + 13.4
							}
						]
		};
		const many = Math.round(cols * rows * 0.75);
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
				hurt: false,
				fell: -1,
				walk: null,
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

	/** Everything that can take a message to the outside. */
	private get ways() {
		return [this.house, ...this.towers.filter((t) => t.up)];
	}

	online = (p: Spot) => this.ways.some((t) => apart(p, t) <= t.r);

	/** How far it is to the closest one of those. */
	private reach(p: Spot) {
		return Math.min(...this.ways.map((t) => apart(p, t)));
	}

	get carriers() {
		return this.people.filter((p) => p.copy);
	}

	/** One of the two closest people to somebody who can't reach anyone. */
	private comes(p: Person) {
		const { sender } = this;
		if (!sender || p.copy || this.done >= 0 || this.carriers.length > 1) return false;
		const far = apart(p, sender);
		return this.people.filter((o) => o !== sender && apart(o, sender) < far).length < 2;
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
		// While the story is told, everybody without a part in it keeps to the other streets.
		const wide = this.cols > this.rows;
		const aside = ([i, j]: [number, number]) =>
			!this.victim ||
			(wide ? j === 2 || (j === 0 && (i === 1 || i === 2)) : j === 0 || i === this.cols - 1);
		const [ahead, any] = [on.filter(aside), ways.filter(aside)];
		const from = ahead.length ? ahead : any.length ? any : on.length ? on : ways;
		const best = (far: (p: Spot) => number) => {
			const by = ([i, j]: [number, number]) => far({ x: (i + 0.5) * BLOCK, y: (j + 0.5) * BLOCK });
			return ways.reduce((a, b) => (by(b) < by(a) ? b : a));
		};
		// Outside of the story, for an SOS from anybody else: the closest two come by if nobody has it yet, and people who
		// carry it tend to go where there is signal. All at their own pace.
		if (this.done < 0 && this.sender && this.sender !== this.victim) {
			if (p.copy && this.random() < 0.6) return best((o) => this.reach(o));
			if (this.comes(p)) return best((o) => apart(o, this.sender!));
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

	/** Where the tornado is, while there is one: past the first tower, past the second, and out of town. */
	get storm(): Spot | null {
		const { clock, towers, w, h, cols, rows } = this;
		const end = SECOND + 5.4;
		if (clock < APPEARS || clock > end) return null;
		const [lands, other] = towers;
		const wide = cols > rows;
		const by = (t: Tower) => ({ x: t.x + (wide ? 34 : -30), y: t.y - 26 });
		const stops: [number, Spot][] = [
			[APPEARS, wide ? { x: w * 0.9, y: h + 230 } : { x: w * 0.75, y: -260 }],
			[FIRST + 0.15, by(other)],
			[SECOND + 0.1, by(lands)],
			[end, wide ? { x: -420, y: -160 } : { x: -330, y: h * 0.55 }]
		];
		let i = 1;
		while (i < stops.length - 1 && clock > stops[i][0]) i++;
		const p = (n: number) => stops[Math.max(0, Math.min(stops.length - 1, n))][1];
		const k = (clock - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
		// A smooth curve through all of them.
		const at = (c: 'x' | 'y') => {
			const [a, b, d, e] = [p(i - 2)[c], p(i - 1)[c], p(i)[c], p(i + 1)[c]];
			return (
				0.5 *
				(2 * b +
					(d - a) * k +
					(2 * a - 5 * b + 4 * d - e) * k * k +
					(3 * b - a - 3 * d + e) * k ** 3)
			);
		};
		return { x: at('x'), y: at('y') };
	}

	/** How close the picture is to the spot where the tower comes down, from 0 to 1. */
	get close() {
		const ease = (v: number) => {
			const k = Math.max(0, Math.min(1, v));
			return k * k * (3 - 2 * k);
		};
		if (this.clock < 0) return 0;
		return ease((this.clock - SECOND + 0.9) / 1.1) * (1 - ease((this.clock - SECOND - 2.5) / 1.2));
	}

	get focus() {
		return this.scene.hit;
	}

	/** Tells the whole story from the beginning. */
	start() {
		this.clear();
		for (const t of this.towers) if (!t.up) this.toggle(t);
		this.clock = 0;
		const { hit, walks } = this.scene;
		const [victim, ...rest] = this.people;
		this.victim = victim;
		for (const p of this.people) p.walk = null;
		const send = (p: Person, line: Spot[], pace: number, at: Spot, when: number) => {
			// How far along they have to be right now to get there in time.
			let far = 0;
			for (let i = 1; i < line.length; i++) {
				const [from, to] = [line[i - 1], line[i]];
				const long = apart(from, to);
				const there = apart(from, at);
				if (Math.abs(there + apart(at, to) - long) < 0.5) {
					far += there;
					break;
				}
				far += long;
			}
			p.walk = { line, pace, far: far - pace * when };
			this.stroll(p, 0);
		};
		// Gets to the spot at the same moment as the tower does.
		send(
			victim,
			[
				{ x: hit.x + 900, y: hit.y },
				{ x: hit.x - 300, y: hit.y }
			],
			STROLL,
			hit,
			SECOND + CRASH
		);
		walks.forEach(({ line, pace, at, when }, i) =>
			send(
				rest[i],
				line.map(([x, y]) => ({ x, y })),
				pace,
				at,
				when
			)
		);
		const many = this.people.length - walks.length - 1;
		const wide = this.cols > this.rows;
		this.people.forEach((p, n) => {
			if (p.walk) return;
			// The rest of them start on the streets where they'll stay.
			const at = (n - walks.length - 1) / many;
			p.a = wide
				? n % 3
					? [Math.floor(at * this.cols), 2]
					: [1 + Math.floor(at * 2), 0]
				: n % 2
					? [this.cols - 1, Math.floor(at * this.rows)]
					: [Math.floor(at * this.cols), 0];
			p.b = p.a;
			p.b = this.next(p);
			p.t = this.random();
			Object.assign(p, this.target(p));
		});
	}

	toggle(t: Tower) {
		t.up = !t.up;
		t.since = 0;
	}

	send(p: Person) {
		const { fell } = p;
		this.clear();
		this.clock = -1;
		p.hurt = true;
		p.fell = Math.max(0, fell);
		if (p !== this.victim) {
			// Everybody is free to go.
			this.victim = null;
			for (const o of this.people) if (o.walk) this.release(o);
		}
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
		p.wait = PAUSE;
	}

	clear() {
		for (const p of this.people) {
			p.copy = null;
			p.told = -1;
			p.hurt = false;
			p.fell = -1;
		}
		this.flights = [];
		this.route = [];
		this.sender = null;
		this.goal = null;
		this.truck = null;
		this.done = -1;
	}

	/** Along the streets from wherever the truck is to right beside whoever is hurt. */
	private drive(to: Spot) {
		const truck = this.truck!;
		const cross = (v: number, many: number) =>
			(Math.max(0, Math.min(many - 1, Math.round(v / BLOCK - 0.5))) + 0.5) * BLOCK;
		const x = cross(to.x, this.cols);
		const y = cross(to.y, this.rows);
		// Out of the firehouse first, if it is still in there.
		const row = cross(truck.y, this.rows);
		const inside =
			Math.abs(truck.y - row) > 12 && Math.abs(truck.x - cross(truck.x, this.cols)) > 12;
		// The street they are on, and the point of it that is next to them.
		const down = Math.abs(to.x - x) < Math.abs(to.y - y);
		// Not right on top of them, or of what they are lying under.
		const early = 40;
		const stop = down
			? { x, y: to.y + (Math.sign(truck.y - to.y) || 1) * early }
			: { x: to.x + (Math.sign(truck.x - to.x) || 1) * early, y };
		const first = {
			x: cross(truck.x + (inside ? Math.sign(to.x - truck.x) * (BLOCK / 2 - 1) : 0), this.cols),
			y: row
		};
		const turns: Spot[] = [{ x: truck.x, y: truck.y }];
		if (inside) turns.push({ x: truck.x, y: row });
		// They may be on the very street that it comes out on.
		const straight = inside && !down && row === y;
		if (!straight) turns.push(first);
		if (straight) turns.push(stop);
		else if (down) turns.push({ x, y: first.y }, stop);
		else {
			const from = Math.sign(first.x - stop.x) || 1;
			const side = cross(stop.x + (from * BLOCK) / 2, this.cols);
			turns.push(
				{ x: first.y === y ? first.x : side, y: first.y },
				{ x: first.y === y ? first.x : side, y },
				stop
			);
		}
		const fine: Spot[] = [turns[0]];
		for (let i = 1; i < turns.length; i++) {
			const [a, b] = [turns[i - 1], turns[i]];
			const many = Math.ceil(apart(a, b) / 7);
			for (let k = 1; k <= many; k++)
				fine.push({ x: a.x + ((b.x - a.x) * k) / many, y: a.y + ((b.y - a.y) * k) / many });
		}
		truck.path = smooth(fine, 14).slice(1);
		truck.there = -1;
	}

	/** Where the truck waits, in the middle of the firehouse with its nose at the door. */
	get parked(): Spot {
		return { x: this.house.x, y: this.house.y + 1 };
	}

	private call() {
		this.truck = {
			...this.parked,
			angle: Math.PI / 2,
			path: [],
			speed: 0,
			there: -1
		};
		this.drive(this.sender!);
	}

	private roll(dt: number, out: Happening[]) {
		const { truck } = this;
		if (!truck) return;
		if (truck.there >= 0) {
			truck.there += dt;
			return;
		}
		let left = 0;
		let at: Spot = truck;
		for (const p of truck.path) {
			left += apart(at, p);
			at = p;
		}
		// Brakes in time.
		truck.speed = Math.min(truck.speed + 230 * dt, 340, 26 + left * 3.2);
		let go = truck.speed * dt;
		while (truck.path.length && go > 0) {
			const [p] = truck.path;
			const d = apart(truck, p);
			if (d > 0.01) {
				const to = Math.atan2(p.y - truck.y, p.x - truck.x);
				const turn = Math.atan2(Math.sin(to - truck.angle), Math.cos(to - truck.angle));
				truck.angle += turn * Math.min(1, Math.min(go, d) / 12);
			}
			if (d > go) {
				truck.x += ((p.x - truck.x) / d) * go;
				truck.y += ((p.y - truck.y) / d) * go;
				return;
			}
			go -= d;
			truck.x = p.x;
			truck.y = p.y;
			truck.path.shift();
		}
		truck.there = 0;
		out.push({ kind: 'there' });
	}

	private release(p: Person) {
		p.walk = null;
		this.drop(p);
	}

	/** Puts somebody who was picked up back on the nearest street. */
	drop(p: Person) {
		p.held = false;
		p.walk = null;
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
		// Whoever is hurt lies where they would have walked.
		if (p.hurt) {
			Object.assign(p, this.target(p));
			if (this.truck) this.drive(p);
		}
	}

	private tell(dt: number, out: Happening[]) {
		if (this.clock < 0) return;
		const before = this.clock;
		this.clock += dt;
		const now = (at: number) => before < at && this.clock >= at;
		if (now(STORM)) out.push({ kind: 'storm' });
		const [lands, other] = this.towers;
		for (const [t, at] of [
			[other, FIRST],
			[lands, SECOND]
		] as const)
			if (now(at) && t.up) {
				this.toggle(t);
				out.push({ kind: 'down' });
			}
		const who = this.victim!;
		const crash = SECOND + CRASH;
		if (before < crash && this.clock >= crash) {
			who.hurt = true;
			who.fell = 0;
			Object.assign(who, this.scene.hit);
		}
		if (this.clock < HURT) return;
		this.send(who);
		out.push({ kind: 'hurt', who });
	}

	/** Further along their own route. At the end of it they go wherever they like. */
	private stroll(p: Person, dt: number) {
		const walk = p.walk!;
		walk.far += walk.pace * dt;
		p.walked += walk.pace * dt;
		let left = Math.max(0, walk.far);
		for (let i = 1; i < walk.line.length; i++) {
			const [a, b] = [walk.line[i - 1], walk.line[i]];
			const long = apart(a, b);
			if (left > long) {
				left -= long;
				continue;
			}
			const k = left / long;
			p.x = a.x + (b.x - a.x) * k;
			p.y = a.y + (b.y - a.y) * k;
			if (b.x !== a.x) p.facing = Math.sign(b.x - a.x);
			return;
		}
		this.release(p);
	}

	/** Which way somebody is walking, or null while they stand. */
	heading(p: Person): Spot | null {
		if (p.held || p.hurt) return null;
		if (!p.walk) return { x: p.b[0] - p.a[0], y: p.b[1] - p.a[1] };
		let left = Math.max(0, p.walk.far);
		const { line } = p.walk;
		for (let i = 1; i < line.length; i++) {
			const long = apart(line[i - 1], line[i]);
			if (left <= long) return { x: line[i].x - line[i - 1].x, y: line[i].y - line[i - 1].y };
			left -= long;
		}
		return null;
	}

	step(dt: number): Happening[] {
		const out: Happening[] = [];
		this.tell(dt, out);
		const bad = this.clock > STORM - 0.4 && this.clock < SECOND + 5;
		this.gloom += Math.max(-0.3 * dt, Math.min(0.75 * dt, (bad ? 1 : 0) - this.gloom));
		const all = this.towers.every((t) => t.up);
		for (const t of this.towers) {
			t.since += dt;
			t.r +=
				((t.up || t.since < CRASH - 0.15 ? (all ? EVERYWHERE : COVER) : 0) - t.r) *
				(1 - Math.exp(-dt * 5));
		}
		this.house.r += ((all ? EVERYWHERE : RANGE) - this.house.r) * (1 - Math.exp(-dt * 5));
		for (const p of this.people) {
			p.since += dt;
			if (p.fell >= 0) p.fell += dt;
			if (p.held || p.hurt) continue;
			if (p.walk) {
				this.stroll(p, dt);
				continue;
			}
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
			if (!this.truck && this.done > LEAVES) this.call();
			this.roll(dt, out);
			return out;
		}
		if (!this.sender) return out;

		// The firehouse keeps looking for phones as well.
		this.house.wait -= dt;
		if (this.house.wait < 0 && !all) {
			this.house.wait = 1.6;
			out.push({ kind: 'ring', at: this.house });
		}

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
			to.wait = 0.25;
			out.push({ kind: 'pass', to, hops: to.copy.hops });
		}
		this.flights = this.flights.filter((f) => f.t < 1);

		for (const p of this.people) {
			if (!p.copy) continue;
			if (this.online(p) && p.since > (p.copy.from ? 0.35 : PAUSE)) {
				this.goal = this.ways
					.filter((t) => apart(p, t) <= t.r)
					.reduce((a, b) => (apart(p, b) < apart(p, a) ? b : a));
				for (let at: Person | null = p; at; at = at.copy!.from) this.route.unshift(at);
				this.done = 0;
				this.flights = [];
				out.push({ kind: 'sent', by: p });
				return out;
			}
			p.wait -= dt;
			if (p.wait > 0) continue;
			p.wait = 0.7;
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
