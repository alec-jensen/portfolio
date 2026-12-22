/** Draws the town for the Beacon demo. The streets are painted once with the power on and once with it off. */
import { BLOCK, COVER, RANGE, ROAD, Town, dice, type Person, type Spot } from './beacon';

type Pen = CanvasRenderingContext2D;

const LINE = '#0b1e26';
const RED = '#ee4a33';
const GREEN = '#58c287';
const CREAM = '#ffeeda';

/** [with the power on, with it off] */
type Pair = readonly [string, string];
const ROADS: Pair = ['#5d6f78', '#1c3a47'];
const MARKS: Pair = ['#a9b6ba', '#2d5262'];
const PAVING: Pair = ['#d9cdb8', '#28505f'];
const GRASS: Pair = ['#83b36a', '#26574f'];
const WATER: Pair = ['#63b9d6', '#174a60'];
const WAVES: Pair = ['#a5deef', '#23627c'];
const LEAVES: Pair = ['#4f8f4c', '#1c4943'];
const LEAVES_TOP: Pair = ['#79b865', '#28594f'];
const SHADE: Pair = ['rgb(60 40 20 / 0.24)', 'rgb(4 14 20 / 0.4)'];
const GLASS: Pair = ['#ffe07a', '#0f2a35'];
const HOUSES: { wall: Pair; roof: Pair }[] = [
	{ wall: ['#f3dfc0', '#4c6b74'], roof: ['#cc3b28', '#5a3f4a'] },
	{ wall: ['#e0603f', '#4d4652'], roof: ['#ffd9b0', '#5f7a82'] },
	{ wall: ['#f2b035', '#566360'], roof: ['#fff0d0', '#6b858a'] },
	{ wall: ['#8ecbe0', '#3b6878'], roof: ['#f7fbf5', '#5d8492'] },
	{ wall: ['#c98a5e', '#465a64'], roof: ['#7c3327', '#3c3d4a'] },
	{ wall: ['#e9e08a', '#526c6d'], roof: ['#5a8f86', '#2f5862'] }
];
const CARS: Pair[] = [
	['#cc3b28', '#56414b'],
	['#fff4e6', '#64808a'],
	['#f2b035', '#5e6a62']
];
const SHIRTS = ['#f2b035', '#8ecbe0', '#e9e08a', '#f08c6a', '#b9a3e3', '#ffeeda', '#7fcf9d'];
const SKINS = ['#f4c9a0', '#c98d62', '#8a5a3c', '#e8b48a', '#6d4630'];
const HAIRS = ['#2a1a14', '#5b3420', '#d9a441', '#1b1b22', '#a34b28'];

const box = (c: Pen, x: number, y: number, w: number, h: number, r: number) => {
	c.beginPath();
	c.roundRect(x, y, w, h, r);
};

function tree(c: Pen, on: 0 | 1, x: number, y: number, r: number) {
	c.fillStyle = SHADE[on];
	c.beginPath();
	c.ellipse(x + r * 0.5, y + r * 0.25, r * 1.1, r * 0.55, 0, 0, 7);
	c.fill();
	c.lineWidth = 2.6;
	c.strokeStyle = LINE;
	c.fillStyle = LEAVES[on];
	c.beginPath();
	c.arc(x, y - r * 0.6, r, 0, 7);
	c.fill();
	c.stroke();
	c.fillStyle = LEAVES_TOP[on];
	c.beginPath();
	c.arc(x - r * 0.28, y - r * 0.9, r * 0.5, 0, 7);
	c.fill();
}

/** Seen from above and a little from the front: a roof, and one wall with windows. */
function house(
	c: Pen,
	on: 0 | 1,
	x: number,
	y: number,
	w: number,
	deep: number,
	high: number,
	random: () => number
) {
	const { wall, roof } = HOUSES[Math.floor(random() * HOUSES.length)];
	const top = y - high;
	c.fillStyle = SHADE[on];
	c.beginPath();
	c.moveTo(x + w, top - deep + 10);
	c.lineTo(x + w + 13, top - deep + 24);
	c.lineTo(x + w + 13, y + 7);
	c.lineTo(x + 10, y + 7);
	c.lineTo(x, y);
	c.lineTo(x + w, y);
	c.fill();
	c.lineWidth = 2.8;
	c.strokeStyle = LINE;
	c.fillStyle = wall[on];
	box(c, x, top - 5, w, high + 5, [0, 0, 4, 4] as unknown as number);
	c.fill();
	c.stroke();
	c.fillStyle = roof[on];
	box(c, x, top - deep, w, deep, 5);
	c.fill();
	c.stroke();

	const across = Math.max(1, Math.floor((w - 8) / 14));
	const down = Math.max(1, Math.floor((high - 5) / 15));
	const gap = w / across;
	const door = Math.floor(random() * across);
	for (let j = 0; j < down; j++)
		for (let i = 0; i < across; i++) {
			const home = random() < 0.8;
			const wx = x + gap * (i + 0.5) - 3.6;
			const wy = top + 5 + j * 15;
			if (j === down - 1 && i === door) {
				c.fillStyle = LINE;
				box(c, wx - 0.6, y - 13, 8.4, 13, [3, 3, 0, 0] as unknown as number);
				c.fill();
				continue;
			}
			c.fillStyle = on ? GLASS[1] : home ? GLASS[0] : '#7d6a55';
			box(c, wx, wy, 7.2, 8.6, 1.6);
			c.fill();
		}
	// Something on the roof.
	const kind = random();
	const rx = x + 8 + random() * Math.max(0, w - 30);
	const ry = top - deep + 7;
	if (deep > 26) {
		c.lineWidth = 2.2;
		c.fillStyle = wall[on];
		if (kind < 0.45) {
			box(c, rx, ry, 14, 10, 2);
			c.fill();
			c.stroke();
		} else if (kind < 0.75) {
			c.beginPath();
			c.arc(rx + 7, ry + 7, 6.5, 0, 7);
			c.fill();
			c.stroke();
		}
	}
}

function block(c: Pen, on: 0 | 1, x: number, y: number, s: number, random: () => number) {
	c.lineWidth = 2.6;
	c.strokeStyle = LINE;
	const kind = random();
	const park = kind < 0.17;
	c.fillStyle = PAVING[on];
	box(c, x, y, s, s, 15);
	c.fill();
	c.stroke();
	if (park) {
		c.fillStyle = GRASS[on];
		box(c, x + 8, y + 8, s - 16, s - 16, 11);
		c.fill();
		c.fillStyle = WATER[on];
		c.beginPath();
		c.ellipse(x + s * 0.62, y + s * 0.66, 25, 15, 0.1, 0, 7);
		c.fill();
		c.stroke();
		for (const [tx, ty, r] of [
			[0.28, 0.36, 15],
			[0.62, 0.3, 12],
			[0.84, 0.42, 10],
			[0.24, 0.8, 12]
		])
			tree(c, on, x + s * tx, y + s * ty, r);
		return;
	}
	const inner = s - 22;
	const left = x + 11;
	const base = y + s - 11;
	if (kind < 0.42) {
		const w = inner * (0.44 + random() * 0.12);
		house(c, on, left, base, w, 30 + random() * 14, 34 + random() * 18, random);
		house(c, on, left + w + 7, base, inner - w - 7, 26 + random() * 16, 22 + random() * 24, random);
	} else if (kind < 0.62) {
		house(c, on, left, base, inner, 42, 36 + random() * 14, random);
	} else {
		const w = inner * (0.4 + random() * 0.2);
		house(c, on, left, y + 53, w, 22, 20, random);
		house(c, on, left + w + 7, y + 53, inner - w - 7, 20, 22, random);
		if (random() < 0.5) {
			house(c, on, left, base, inner * 0.6, 20, 21, random);
			tree(c, on, left + inner * 0.84, base - 3, 12);
		} else {
			tree(c, on, left + inner * 0.13, base - 3, 12);
			house(c, on, left + inner * 0.34, base, inner * 0.66, 20, 21, random);
		}
	}
}

function streets(c: Pen, town: Town, on: 0 | 1, seed: number) {
	const { w, h, cols, rows } = town;
	const random = dice(seed);
	c.fillStyle = ROADS[on];
	c.fillRect(0, 0, w, h);
	const river = cols > 4 ? Math.floor(cols / 2) - 1 : -9;
	const s = BLOCK - ROAD;
	c.lineCap = 'round';
	c.lineWidth = 2.6;
	c.strokeStyle = MARKS[on];
	c.setLineDash([13, 15]);
	for (let i = 0; i < cols; i++) {
		c.beginPath();
		c.moveTo((i + 0.5) * BLOCK, 0);
		c.lineTo((i + 0.5) * BLOCK, h);
		c.stroke();
	}
	for (let j = 0; j < rows; j++) {
		c.beginPath();
		c.moveTo(0, (j + 0.5) * BLOCK);
		c.lineTo(w, (j + 0.5) * BLOCK);
		c.stroke();
	}
	c.setLineDash([]);
	c.fillStyle = ROADS[on];
	for (let i = 0; i < cols; i++)
		for (let j = 0; j < rows; j++)
			c.fillRect((i + 0.5) * BLOCK - 26, (j + 0.5) * BLOCK - 26, 52, 52);
	for (let j = -1; j < rows; j++)
		for (let i = -1; i < cols; i++) {
			const x = (i + 0.5) * BLOCK + ROAD / 2;
			const y = (j + 0.5) * BLOCK + ROAD / 2;
			if (i !== river) {
				block(c, on, x, y, s, random);
				continue;
			}
			c.fillStyle = WATER[on];
			c.strokeStyle = LINE;
			c.lineWidth = 2.6;
			c.beginPath();
			c.rect(x, y - 1, s, s + 2);
			c.fill();
			c.stroke();
			c.strokeStyle = WAVES[on];
			c.lineWidth = 3.4;
			for (let k = 0; k < 7; k++) {
				const wx = x + 14 + random() * (s - 48);
				const wy = y + 14 + k * 14;
				c.beginPath();
				c.moveTo(wx, wy);
				c.quadraticCurveTo(wx + 6, wy - 6, wx + 12, wy);
				c.quadraticCurveTo(wx + 18, wy + 6, wx + 24, wy);
				c.stroke();
			}
		}
	// Cars nobody is driving, on their own side of the road.
	for (let k = 0; k < cols * rows * 0.5; k++) {
		const across = random() < 0.5;
		const i = Math.floor(random() * cols);
		const j = Math.floor(random() * rows);
		const along = BLOCK * (0.86 + random() * 0.28);
		const side = random() < 0.5 ? -12 : 12;
		c.save();
		c.translate(
			(i + 0.5) * BLOCK + (across ? along : side),
			(j + 0.5) * BLOCK + (across ? side : along)
		);
		if (!across) c.rotate(Math.PI / 2);
		c.fillStyle = CARS[Math.floor(random() * CARS.length)][on];
		c.strokeStyle = LINE;
		c.lineWidth = 2.6;
		box(c, -16, -8, 32, 16, 6);
		c.fill();
		c.stroke();
		c.fillStyle = LINE;
		box(c, -7, -5.5, 5, 11, 2);
		c.fill();
		box(c, 6, -5.5, 4, 11, 2);
		c.fill();
		c.restore();
	}
}

interface Ring {
	at: Person;
	t: number;
}

export class TownView {
	private c: Pen;
	private lit = document.createElement('canvas');
	private dark = document.createElement('canvas');
	private scale = 1;
	private rings: Ring[] = [];
	/** What's under the cursor. */
	near: Person | 'tower' | null = null;

	constructor(
		private canvas: HTMLCanvasElement,
		private town: Town,
		private seed: number
	) {
		this.c = canvas.getContext('2d')!;
	}

	size(width: number) {
		const sharp = Math.min(2, devicePixelRatio || 1);
		this.scale = (width * sharp) / this.town.w;
		[this.lit, this.dark].forEach((layer, on) => {
			layer.width = Math.round(width * sharp);
			layer.height = Math.round(this.town.h * this.scale);
			const c = layer.getContext('2d')!;
			c.scale(this.scale, this.scale);
			streets(c, this.town, on as 0 | 1, this.seed);
		});
		this.canvas.width = this.lit.width;
		this.canvas.height = this.lit.height;
	}

	ring(at: Person) {
		this.rings.push({ at, t: 0 });
	}

	draw(time: number, dt: number) {
		const { c, town, scale } = this;
		const { tower } = town;
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.drawImage(this.dark, 0, 0);
		c.save();
		c.beginPath();
		c.arc(tower.x * scale, tower.y * scale, COVER * scale, 0, 7);
		c.clip();
		c.drawImage(this.lit, 0, 0);
		c.restore();
		c.setTransform(scale, 0, 0, scale, 0, 0);
		c.lineCap = c.lineJoin = 'round';
		c.strokeStyle = CREAM;
		c.lineWidth = 3.5;
		c.beginPath();
		c.arc(tower.x, tower.y, COVER, 0, 7);
		c.stroke();

		for (const r of this.rings) {
			r.t += dt / 0.9;
			if (r.t >= 1) continue;
			const wide = RANGE * (1 - (1 - r.t) ** 3);
			c.globalAlpha = (1 - r.t) * 0.9;
			c.strokeStyle = RED;
			c.lineWidth = 3.5;
			c.beginPath();
			c.arc(r.at.x, r.at.y - 14, wide, 0, 7);
			c.stroke();
			c.globalAlpha = (1 - r.t) * 0.13;
			c.fillStyle = RED;
			c.fill();
		}
		c.globalAlpha = 1;
		this.rings = this.rings.filter((r) => r.t < 1);

		if (town.done >= 0) this.route();
		const order: (Person | 'tower')[] = [...town.people];
		order.push('tower');
		order.sort(
			(a, b) => (a === 'tower' ? tower.y + 16 : a.y) - (b === 'tower' ? tower.y + 16 : b.y)
		);
		for (const it of order) {
			if (it === 'tower') this.mast(time);
			else this.person(it, time);
		}
		for (const f of town.flights) {
			const k = f.t * f.t * (3 - 2 * f.t);
			const x = f.from.x + (f.to.x - f.from.x) * k;
			const y = f.from.y + (f.to.y - f.from.y) * k - 20 - Math.sin(k * Math.PI) * 26;
			c.fillStyle = RED;
			c.strokeStyle = CREAM;
			c.lineWidth = 3;
			c.beginPath();
			c.arc(x, y, 7, 0, 7);
			c.fill();
			c.stroke();
		}
		this.bubbles();
	}

	/** The way the message went: straight where it was passed on, and dotted where somebody walked with it. */
	private route() {
		const { c, town } = this;
		const { route, done, tower } = town;
		const legs: { from: Spot; to: Spot; walk: boolean }[] = [];
		route.forEach((p, i) => {
			const { gave, got, from, path } = p.copy!;
			if (from) legs.push({ from: gave, to: got, walk: false });
			const next = route[i + 1]?.copy;
			const walked = [got, ...(next ? [...path.slice(0, next.left), next.gave] : path)];
			for (let k = 1; k < walked.length; k++)
				legs.push({ from: walked[k - 1], to: walked[k], walk: true });
		});
		const end = route[route.length - 1].copy!;
		legs.push({
			from: end.path.at(-1) ?? end.got,
			to: { x: tower.x, y: tower.y - 74 },
			walk: false
		});
		const long = legs.map((l) => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y));
		let left = Math.min(1, done / 0.9) * long.reduce((a, b) => a + b, 0);
		legs.forEach(({ from, to, walk }, i) => {
			if (left <= 0 || long[i] < 1) return;
			const k = Math.min(1, left / long[i]);
			left -= long[i];
			const last = i === legs.length - 1 ? 0 : 14;
			c.beginPath();
			c.moveTo(from.x, from.y - 14);
			c.lineTo(from.x + (to.x - from.x) * k, from.y - 14 + (to.y - last - from.y + 14) * k);
			// The dots carry on from one step to the next.
			c.setLineDash(walk ? [0.1, 12] : []);
			c.lineDashOffset = walk
				? long.slice(0, i).reduce((a, n, m) => a + (legs[m].walk ? n : 0), 0)
				: 0;
			c.strokeStyle = LINE;
			c.lineWidth = walk ? 10 : 12;
			c.stroke();
			c.strokeStyle = '#f2b035';
			c.lineWidth = walk ? 5.5 : 6.5;
			c.stroke();
		});
		c.setLineDash([]);
		c.lineDashOffset = 0;
	}

	private mast(time: number) {
		const { c, town, near } = this;
		const { x, y } = town.tower;
		const grow = near === 'tower' ? 1.08 : 1;
		c.save();
		c.translate(x, y + 16);
		c.scale(grow, grow);
		c.fillStyle = 'rgb(8 20 26 / 0.35)';
		c.beginPath();
		c.ellipse(8, 0, 30, 9, 0, 0, 7);
		c.fill();
		const legs = () => {
			c.beginPath();
			c.moveTo(-19, 0);
			c.lineTo(-4, -84);
			c.lineTo(4, -84);
			c.lineTo(19, 0);
			for (const [a, b] of [
				[0, 26],
				[26, 48],
				[48, 66]
			]) {
				const wa = 19 - a * 0.18;
				const wb = 19 - b * 0.18;
				c.moveTo(-wa, -a);
				c.lineTo(wb, -b);
				c.lineTo(-wb, -b);
				c.lineTo(wa, -a);
			}
		};
		legs();
		c.strokeStyle = LINE;
		c.lineWidth = 9;
		c.stroke();
		legs();
		c.strokeStyle = CREAM;
		c.lineWidth = 4;
		c.stroke();
		c.strokeStyle = LINE;
		c.lineWidth = 2.8;
		c.fillStyle = RED;
		for (const side of [-1, 1]) {
			box(c, side * 11 - 4.5, -92, 9, 24, 4);
			c.fill();
			c.stroke();
		}
		c.fillStyle = Math.sin(time * 4) > 0 ? RED : '#8c2a1e';
		c.beginPath();
		c.arc(0, -95, 5.5, 0, 7);
		c.fill();
		c.stroke();
		const { done } = town;
		if (done > 0.7 && done < 2.6)
			for (const late of [0, 0.4]) {
				const t = (done - 0.7 - late) / 1.4;
				if (t <= 0 || t >= 1) continue;
				c.globalAlpha = 1 - t;
				c.strokeStyle = GREEN;
				c.lineWidth = 5;
				c.beginPath();
				c.arc(0, -80, 20 + t * 110, 0, 7);
				c.stroke();
			}
		c.restore();
	}

	private person(p: Person, time: number) {
		const { c, town } = this;
		const has = !!p.copy;
		const told = p.told >= 0;
		const step = p.held ? Math.sin(time * 16) * 0.9 : Math.sin(p.walked * 0.32);
		// A hop when the message comes in, and when they hear that it arrived.
		const since = told ? p.told : has ? p.since : 9;
		const hop = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 11 : 0;
		c.save();
		c.translate(p.x, p.y);
		if (has) {
			const r = 21 + Math.sin(time * 5 + p.id) * 1.5;
			c.fillStyle = told ? GREEN : RED;
			c.globalAlpha = 0.4;
			c.beginPath();
			c.ellipse(0, 0, r, r * 0.52, 0, 0, 7);
			c.fill();
			c.globalAlpha = 1;
			c.lineWidth = 3;
			c.strokeStyle = c.fillStyle;
			c.stroke();
		} else {
			c.fillStyle = 'rgb(4 14 20 / 0.45)';
			c.beginPath();
			c.ellipse(0, 0, 12, 5.5, 0, 0, 7);
			c.fill();
		}
		c.translate(0, -hop - (p.held ? 16 : 0));
		const grow = p.held ? 1.25 : this.near === p ? 1.16 : 1;
		c.scale(grow * (p.facing < 0 ? -1 : 1), grow);
		c.strokeStyle = LINE;
		c.lineWidth = 6.5;
		c.beginPath();
		c.moveTo(-3, -12);
		c.lineTo(-3 + step * 5, -1);
		c.moveTo(3, -12);
		c.lineTo(3 - step * 5, -1);
		c.stroke();
		c.lineWidth = 2.8;
		c.fillStyle = SHIRTS[p.id % SHIRTS.length];
		box(c, -8.5, -29, 17, 19, 7);
		c.fill();
		c.stroke();
		c.fillStyle = SKINS[(p.id * 3) % SKINS.length];
		c.beginPath();
		c.arc(0, -36, 8.8, 0, 7);
		c.fill();
		c.stroke();
		c.fillStyle = HAIRS[(p.id * 2 + 1) % HAIRS.length];
		c.beginPath();
		c.arc(0, -36, 8.8, Math.PI * 0.92, Math.PI * 1.98);
		c.quadraticCurveTo(1, -41, -8.6, -33.8);
		c.fill();
		c.stroke();
		// Their phone.
		c.fillStyle = told ? GREEN : has ? RED : town.online(p) ? '#ffe07a' : '#4a6a76';
		box(c, 6, -25, 8, 12.5, 2.4);
		c.fill();
		c.stroke();
		c.restore();
	}

	private bubbles() {
		const { sender } = this.town;
		if (!sender) return;
		const told = sender.told >= 0;
		const c = this.c;
		const text = told ? 'They got it!' : 'SOS';
		const age = told ? sender.told : sender.since;
		const pop = Math.min(1, age / 0.22);
		c.save();
		// Letters stay readable however small the town is drawn.
		const big = Math.max(1, (0.74 * Math.min(2, devicePixelRatio || 1)) / this.scale);
		c.font = '800 19px "Google Sans Flex", sans-serif';
		const wide = c.measureText(text).width + 26;
		const half = (wide / 2) * big;
		const x = Math.max(half + 6, Math.min(this.town.w - half - 6, sender.x));
		const up = sender.y - 54 - (sender.held ? 22 : 0);
		const below = up - 40 * big < 0;
		c.translate(x, below ? sender.y + 14 + 38 * big : up);
		c.scale(big * (0.6 + 0.4 * pop), big * (0.6 + 0.4 * pop));
		c.fillStyle = told ? GREEN : RED;
		c.strokeStyle = LINE;
		c.lineWidth = 3;
		box(c, -wide / 2, -34, wide, 32, 13);
		c.fill();
		c.stroke();
		if (!below) {
			const tip = (sender.x - x) / big;
			c.beginPath();
			c.moveTo(tip - 6, -4);
			c.lineTo(tip, 6);
			c.lineTo(tip + 6, -4);
			c.fill();
			c.beginPath();
			c.moveTo(tip - 6, -2);
			c.lineTo(tip, 6);
			c.lineTo(tip + 6, -2);
			c.stroke();
		}
		c.fillStyle = told ? LINE : '#fff';
		c.textAlign = 'center';
		c.fillText(text, 0, -11.5);
		c.restore();
	}
}
