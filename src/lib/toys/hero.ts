/**
 * The hero as a toy box. Every letter and both big shapes sit on a spring that pulls them home, smaller shapes drift
 * around between them, and everything can be grabbed and thrown. All of it collides by the outline it is drawn with.
 */
import Matter from 'matter-js';
import * as decomp from 'poly-decomp-es';
import { listen } from '$lib/demos/audio.svelte';
import { Sound } from '$lib/demos/sound';
import { outline } from './glyph';
import { corners, rounded, type Point } from './shape';

const { Bodies, Body, Collision, Common, Composite, Constraint, Engine, Events, Query, Vertices } =
	Matter;

// Letters aren't convex, so they are put together from pieces that are.
Common.setDecomp(decomp);

const WALL = 1;
const HOME = 2;
const DRIFT = 4;
/** Whatever is being held or was just thrown. Only that runs into everything. */
const HOT = 8;
const TEXT = 16;
const LETTER = 32;
const BLOB = 64;
/** In pixels per sixtieth of a second. */
const FASTEST = 75;

const TONES = ['red', 'amber', 'lemon', 'sky', 'cream'];
const SHAPES = ['50%', '32%', '50% 14% 50% 50%', '50% 50% 20% 20%', '18% 50% 18% 50%'];

interface Thing {
	body: Matter.Body;
	el: HTMLElement;
	/** Where it belongs. Drifters have no home. */
	home: { x: number; y: number } | null;
	/** How far the middle of the element is from the corner it is drawn from. */
	size: number;
	hot: number;
	phase: number;
	letter: boolean;
	/** For how long it has been kept from getting home, in seconds. */
	lost: number;
	/** Slips past the others, because they were in its way for too long. */
	ghost: boolean;
	/** For the shapes. Letters don't change. */
	form?: Form;
	/** Seconds that it still flies freely after a throw. */
	free: number;
	/** Seconds until its corners have stopped changing. */
	morph: number;
	/** Two things with the same number below 0 never touch each other. */
	group: number;
	/** What it is solid to while it's calm. */
	meets: number;
}

interface Form {
	w: number;
	h: number;
	/** Where the middle of the element is when nothing has moved it. */
	rest: Point;
	/** From there to the centre of mass, before it is turned. */
	off: Point;
	/** The angle that CSS gives it. */
	tilt: number;
	/** What the outline was made from. */
	key: string;
}

const turn = ({ x, y }: Point, a: number): Point => ({
	x: x * Math.cos(a) - y * Math.sin(a),
	y: x * Math.sin(a) + y * Math.cos(a)
});

/** Whether two things touch, by the pieces they are made of. */
const pieces = (b: Matter.Body) => (b.parts.length > 1 ? b.parts.slice(1) : b.parts);
const touch = (a: Matter.Body, b: Matter.Body) =>
	pieces(a).some((p) => pieces(b).some((q) => !!Collision.collides(p, q)));

export function play(node: HTMLElement) {
	const sound = new Sound(['bonk', 'pop', 'shuffle']);
	const quiet = listen(sound, node);
	const letters = [...node.querySelectorAll<HTMLElement>('h1 i')];
	const blobs = [...node.querySelectorAll<HTMLElement>('.blob')];
	const text = node.querySelector('p')!;
	let engine = Engine.create({ positionIterations: 14, velocityIterations: 10 });
	let things: Thing[] = [];
	/** The two big shapes. */
	let big: Thing[] = [];
	let w = 0;
	let h = 0;
	let frame = 0;
	let last = 0;
	let spare = 0;
	let time = 0;
	let nextNudge = 5;
	let falling = 0;
	let seen = true;
	let pointer: { x: number; y: number } | null = null;
	let hand: { joint: Matter.Constraint; thing: Thing; id: number; far: number } | null = null;
	const aim = { x: 0, y: 0 };
	/** Where the hand has been lately, to know how fast it lets go. */
	let trail: { x: number; y: number; t: number }[] = [];

	const calm = (t: Thing) => ({
		category: t.ghost ? HOME : t.letter ? LETTER : t.home ? BLOB : DRIFT,
		mask: t.ghost ? WALL | DRIFT : t.meets,
		group: t.group
	});
	function heat(t: Thing) {
		t.hot = 1.6;
		t.lost = 0;
		t.ghost = false;
		t.body.collisionFilter = {
			category: HOT,
			mask: WALL | HOME | LETTER | BLOB | DRIFT | HOT | TEXT,
			group: t.group
		};
	}

	/** Makes the outline that collides match the one on the screen. Hovering and tapping change it. */
	function reshape(t: Thing) {
		const { form, body, el } = t;
		if (!form) return;
		const style = getComputedStyle(el);
		const tilt = t.home ? ((parseFloat(style.rotate) || 0) * Math.PI) / 180 : 0;
		const round = corners(style, form.w, form.h);
		const key = `${tilt.toFixed(3)} ${round.flat().map((n) => n.toFixed(1))}`;
		if (key === form.key) return;
		const points = rounded(form.w, form.h, round, 9);
		const off = Vertices.centre(points as Matter.Vertex[]);
		// The middle of the element stays where it is, so the centre of mass moves a little.
		const before = turn(form.off, body.angle + form.tilt);
		const after = turn(off, body.angle + tilt);
		const first = !form.key;
		Object.assign(form, { off, tilt, key });
		const velocity = Body.getVelocity(body);
		const spin = Body.getAngularVelocity(body);
		Body.setVertices(
			body,
			points.map((p) => turn(p, body.angle + tilt) as Matter.Vertex)
		);
		if (!first)
			Body.setPosition(body, {
				x: body.position.x - before.x + after.x,
				y: body.position.y - before.y + after.y
			});
		Body.setVelocity(body, velocity);
		Body.setAngularVelocity(body, spin);
		if (t.home) {
			const at = turn(off, tilt);
			t.home = { x: form.rest.x + at.x, y: form.rest.y + at.y };
			if (first) Body.setPosition(body, t.home);
		}
	}

	/**
	 * On a phone the two big shapes overlap on purpose. They leave each other alone for as long as they do, and are solid
	 * again once they have been pulled apart.
	 */
	function part(home = false) {
		const [one, two] = big;
		if (!two || (!home && !one.group)) return;
		const group = touch(one.body, two.body) ? -1 : 0;
		for (const t of big) {
			t.group = group;
			t.body.collisionFilter = { ...t.body.collisionFilter, group };
		}
	}

	function dress(el: HTMLElement) {
		const tone = TONES[Math.floor(Math.random() * TONES.length)];
		el.style.background = `var(--${tone})`;
		el.style.borderRadius = SHAPES[Math.floor(Math.random() * SHAPES.length)];
	}

	function build() {
		const box = node.getBoundingClientRect();
		if (!box.width || (box.width === w && box.height === h)) return;
		w = box.width;
		h = box.height;
		hand = null;
		for (const t of things) {
			if (t.home) t.el.style.transform = t.el.style.transformOrigin = '';
			else t.el.remove();
		}
		// Measured at their normal weight, wherever the cursor is.
		for (const el of letters) el.style.width = el.style.fontWeight = '';
		things = [];
		engine = Engine.create({ positionIterations: 14, velocityIterations: 10 });
		engine.gravity.y = 0;
		Events.on(engine, 'collisionStart', bump);

		const still = { isStatic: true, restitution: 0.6 };
		const T = 300;
		const wall = { ...still, collisionFilter: { category: WALL, mask: 0xffff, group: 0 } };
		const p = text.getBoundingClientRect();
		// As wide as the words really are, not as the paragraph may be.
		const range = document.createRange();
		range.selectNodeContents(text);
		const words = range.getBoundingClientRect();
		Composite.add(engine.world, [
			Bodies.rectangle(w / 2, -T / 2, w + T * 2, T, wall),
			Bodies.rectangle(w / 2, h + T / 2, w + T * 2, T, wall),
			Bodies.rectangle(-T / 2, h / 2, T, h + T * 2, wall),
			Bodies.rectangle(w + T / 2, h / 2, T, h + T * 2, wall),
			Bodies.rectangle(
				words.left - box.left + words.width / 2,
				p.top - box.top + p.height / 2,
				words.width + 24,
				p.height + 16,
				{ ...still, collisionFilter: { category: TEXT, mask: DRIFT | HOT, group: 0 } }
			)
		]);

		const add = (el: HTMLElement, body: Matter.Body, home: boolean, form?: Form) => {
			const letter = letters.includes(el);
			const t: Thing = {
				el,
				body,
				home: home ? { x: body.position.x, y: body.position.y } : null,
				size: 0,
				hot: 0,
				phase: Math.random() * 100,
				letter,
				lost: 0,
				ghost: false,
				form,
				free: 0,
				morph: 0,
				group: 0,
				meets: WALL | HOME | LETTER | BLOB | DRIFT | HOT | (home ? 0 : TEXT)
			};
			reshape(t);
			body.collisionFilter = calm(t);
			things.push(t);
			Composite.add(engine.world, body);
			return t;
		};
		const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
		const spots = letters.map((el) => el.getBoundingClientRect());
		letters.forEach((el, i) => {
			const r = spots[i];
			// A letter that gets thinner under the cursor must not pull the others along.
			el.style.width = `${r.width}px`;
			const style = getComputedStyle(el);
			const em = parseFloat(style.fontSize);
			const { points, advance } = outline(pen, el.textContent ?? '', style.fontFamily);
			const ink = pen.measureText('');
			// The baseline: the box of an inline letter is centred on its line.
			const base =
				r.top -
				box.top +
				r.height / 2 +
				((ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 / 200) * em;
			// The canvas can't draw the exact width of the font that the page uses.
			const wide = (r.width - (parseFloat(style.letterSpacing) || 0)) / advance;
			const shape = points.map(
				(p) => ({ x: r.left - box.left + p.x * wide, y: base + p.y * em }) as Matter.Vertex
			);
			const middle = Vertices.centre(shape);
			el.style.transformOrigin = `${middle.x - r.left + box.left}px ${middle.y - r.top + box.top}px`;
			add(
				el,
				Bodies.fromVertices(
					middle.x,
					middle.y,
					[shape],
					{ density: 0.002, restitution: 0.5, friction: 0.02 },
					true
				),
				true
			);
		});
		// Some stand closer together than their outlines allow, so those are made a little smaller until nothing
		// pushes while the name is at rest.
		for (let i = 0; i < letters.length; i++)
			for (let j = i + 1; j < letters.length; j++) {
				const [one, two] = [things[i].body, things[j].body];
				for (let k = 0; k < 12 && touch(one, two); k++) {
					Body.scale(one, 0.98, 0.98);
					Body.scale(two, 0.98, 0.98);
				}
			}
		for (const el of blobs) {
			const r = (el.offsetParent as HTMLElement).getBoundingClientRect();
			const rest = { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
			add(
				el,
				Bodies.rectangle(rest.x, rest.y, r.width, r.height, {
					density: 0.0016,
					restitution: 0.55,
					friction: 0.02
				}),
				true,
				{ w: r.width, h: r.height, rest, off: { x: 0, y: 0 }, tilt: 0, key: '' }
			);
		}
		big = things.filter((t) => t.form);
		for (const t of big) {
			if (things.some((o) => o.letter && touch(t.body, o.body))) t.meets &= ~LETTER;
			t.body.collisionFilter = calm(t);
		}
		part(true);

		// The drifters start wherever there is room.
		const unit = Math.min(w / 100, h / 53);
		const many = w < 700 ? 6 : 9;
		const taken = Composite.allBodies(engine.world);
		for (let i = 0; i < many; i++) {
			const size = unit * (w < 700 ? 8 : 3) + Math.random() * unit * (w < 700 ? 7 : 4);
			let spot = { x: 0, y: 0 };
			let free = false;
			for (let k = 0; k < 60 && !free; k++) {
				spot = {
					x: size + Math.random() * (w - size * 2),
					y: size + Math.random() * (h - size * 2)
				};
				const half = size * 0.6;
				free = !Query.region(taken, {
					min: { x: spot.x - half, y: spot.y - half },
					max: { x: spot.x + half, y: spot.y + half }
				}).length;
			}
			if (!free) continue;
			const el = document.createElement('i');
			el.className = 'drifter';
			el.setAttribute('aria-hidden', 'true');
			el.style.width = el.style.height = `${size}px`;
			dress(el);
			node.append(el);
			el.animate([{ scale: 0 }, { scale: 1 }], {
				duration: 700,
				delay: 150 + i * 90,
				easing: 'cubic-bezier(.3,1.6,.5,1)',
				fill: 'backwards'
			});
			const t = add(
				el,
				Bodies.rectangle(spot.x, spot.y, size, size, {
					density: 0.0011,
					restitution: 0.85,
					friction: 0.01,
					frictionAir: 0.01
				}),
				false,
				{ w: size, h: size, rest: spot, off: { x: 0, y: 0 }, tilt: 0, key: '' }
			);
			t.size = size;
			taken.push(t.body);
		}
		draw();
	}

	function bump(e: Matter.IEventCollision<Matter.Engine>) {
		for (const { bodyA, bodyB } of e.pairs) {
			const [a, b] = [bodyA.parent, bodyB.parent];
			const speed = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
			if (speed < 1.6) continue;
			const size = Math.sqrt(Math.min(a.isStatic ? 1e9 : a.area, b.isStatic ? 1e9 : b.area));
			sound.play(
				'bonk',
				Math.min(0.35, speed / 40),
				Math.max(0.55, Math.min(2.2, 160 / size)),
				0.05
			);
		}
	}

	function draw() {
		for (const { body, el, home, form } of things) {
			const { x, y } = body.position;
			const a = body.angle;
			if (!form) {
				const dx = x - home!.x;
				const dy = y - home!.y;
				const away = Math.abs(dx) + Math.abs(dy) + Math.abs(a) * 60 > 0.15;
				el.style.transform = away ? `translate(${dx}px, ${dy}px) rotate(${a}rad)` : '';
				continue;
			}
			const off = turn(form.off, a + form.tilt);
			if (!home) {
				el.style.transform = `translate(${x - off.x - form.w / 2}px, ${y - off.y - form.h / 2}px) rotate(${a}rad)`;
				continue;
			}
			// CSS turns the element first, and with it the direction it is moved in.
			const d = turn({ x: x - off.x - form.rest.x, y: y - off.y - form.rest.y }, -form.tilt);
			const away = Math.abs(d.x) + Math.abs(d.y) + Math.abs(a) * 60 > 0.15;
			el.style.transform = away ? `translate(${d.x}px, ${d.y}px) rotate(${a}rad)` : '';
		}
	}

	function step(dt: number) {
		time += dt;
		falling = Math.max(0, falling - dt);
		engine.gravity.y = falling ? 1.4 : 0;
		if (hand) {
			const { pointA } = hand.joint;
			const dx = aim.x - pointA.x;
			const dy = aim.y - pointA.y;
			const k = Math.min(1, 26 / (Math.hypot(dx, dy) || 1));
			pointA.x += dx * k;
			pointA.y += dy * k;
			heat(hand.thing);
		}
		for (const t of things) {
			if (t.morph) t.morph = Math.max(0, t.morph - dt);
			const { body, home } = t;
			const { x, y } = body.position;
			// Not body.velocity: that is per step, and setVelocity wants it per sixtieth of a second.
			let { x: vx, y: vy } = Body.getVelocity(body);
			if (t.free) t.free = Math.max(0, t.free - dt);
			if (t.hot) {
				t.hot = Math.max(0, t.hot - dt);
				if (!t.hot) body.collisionFilter = calm(t);
			}
			const held = hand?.thing === t;
			if (home && !t.hot && !falling) {
				// Two things that have to swap places would push against each other for ever.
				const far = Math.hypot(home.x - x, home.y - y);
				if (t.ghost ? far < 1 : far < 4) {
					t.lost = 0;
					if (t.ghost) {
						t.ghost = false;
						body.collisionFilter = calm(t);
						if (t.form) part(true);
					}
				} else if (!hand && !t.ghost) {
					t.lost += body.speed < 0.5 ? dt * 3 : dt;
					if (t.lost > 2.4) {
						t.ghost = true;
						body.collisionFilter = calm(t);
					}
				}
			}
			if (home && !held && !falling) {
				// Something that was thrown flies first, and only then is it pulled back.
				const pull = 1 - Math.min(1, t.free / 0.4);
				const drag = 0.99 - 0.045 * pull;
				vx = vx * drag + (home.x - x) * 0.0062 * pull;
				vy = vy * drag + (home.y - y) * 0.0062 * pull;
				Body.setAngularVelocity(
					body,
					Body.getAngularVelocity(body) * 0.94 -
						Math.atan2(Math.sin(body.angle), Math.cos(body.angle)) * 0.006
				);
			} else if (!home && !held && !falling) {
				// A slow current that is different everywhere.
				vx += Math.sin(time * 0.31 + t.phase + y * 0.004) * 0.0028;
				vy += Math.cos(time * 0.27 + t.phase * 1.7 + x * 0.004) * 0.0028;
				if (pointer && !hand && !t.free) {
					// It holds still for a cursor that comes close, so that it's easy to catch.
					const d = Math.hypot(x - pointer.x, y - pointer.y) - t.size / 2;
					if (d < 90) {
						const calmer = 1 - 0.07 * Math.min(1, 1.3 - d / 90);
						vx *= calmer;
						vy *= calmer;
					}
				}
			}
			const speed = Math.hypot(vx, vy);
			// Any faster and it could jump over a letter from one step to the next.
			const k = speed > FASTEST ? FASTEST / speed : 1;
			if (!held) Body.setVelocity(body, { x: vx * k, y: vy * k });
			// Thrown so hard that it got out: bring it back.
			if (x < -60 || y < -60 || x > w + 60 || y > h + 60) {
				Body.setPosition(body, home ?? { x: w / 2, y: h / 2 });
				Body.setVelocity(body, { x: 0, y: 0 });
			}
		}
		// Every few seconds one of them sets off towards the name.
		if (time > nextNudge) {
			nextNudge = time + 3.5 + Math.random() * 4;
			const drifters = things.filter((t) => !t.home);
			const from = drifters[Math.floor(Math.random() * drifters.length)];
			const to = things[Math.floor(Math.random() * letters.length)];
			if (from && to?.home) {
				const dx = to.home.x - from.body.position.x;
				const dy = to.home.y - from.body.position.y;
				const d = Math.hypot(dx, dy) || 1;
				Body.setVelocity(from.body, { x: (dx / d) * 3.5, y: (dy / d) * 3.5 });
			}
		}
		Engine.update(engine, 1000 / 120);
	}

	function tick(now: number) {
		frame = 0;
		spare = Math.min(0.05, spare + (now - last) / 1000);
		last = now;
		for (const t of things) if (t.form && (t.home || t.morph)) reshape(t);
		part();
		for (; spare >= 1 / 120; spare -= 1 / 120) step(1 / 120);
		draw();
		run(now);
	}
	function run(now = performance.now()) {
		if (frame || !seen || document.hidden || !things.length) return;
		last = now;
		frame = requestAnimationFrame(tick);
	}

	const at = (e: PointerEvent) => {
		const box = node.getBoundingClientRect();
		return {
			x: Math.max(6, Math.min(w - 6, e.clientX - box.left)),
			y: Math.max(6, Math.min(h - 6, e.clientY - box.top))
		};
	};
	/** What is under the cursor, by its real outline, or else whatever is closest within reach. Small things come first. */
	function find(p: Point, reach: number) {
		const by = [...things].sort((a, b) => +!!a.home - +!!b.home || a.body.area - b.body.area);
		const on = (q: Point) => by.find((t) => Query.point([t.body], q).length);
		const hit = on(p);
		if (hit) return hit;
		for (let r = 4; r <= reach; r += 4)
			for (let i = 0; i < 12; i++) {
				const a = (i / 12) * Math.PI * 2;
				const near = on({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
				if (near) return near;
			}
	}
	const reach = (e: PointerEvent) => (e.pointerType === 'mouse' ? 14 : 24);
	/** Links in the text and in the menu are never covered by something that is only close. */
	const link = (e: Event) => (e.target as Element).closest('a:not(.blob)');

	const down = (e: PointerEvent) => {
		blocked = false;
		if (hand || e.button || link(e)) return;
		const p = at(e);
		const thing = find(p, reach(e));
		if (!thing) return;
		// A letter in front of a shape: only the letter was meant, not the link in the shape.
		blocked = !thing.el.contains(e.target as Element);
		Object.assign(aim, p);
		trail = [{ ...p, t: e.timeStamp }];
		const { body } = thing;
		const joint = Constraint.create({
			pointA: { ...p },
			bodyB: body,
			pointB: { x: p.x - body.position.x, y: p.y - body.position.y },
			length: 0,
			stiffness: 0.09,
			damping: 0.12
		});
		Composite.add(engine.world, joint);
		hand = { joint, thing, id: e.pointerId, far: 0 };
		thing.el.classList.add('held');
		node.dataset.holding = '';
		node.style.cursor = 'grabbing';
	};
	/** Otherwise dragging would select the text. */
	const press = (e: MouseEvent) => {
		if (hand) e.preventDefault();
	};
	const move = (e: PointerEvent) => {
		const p = at(e);
		if (e.pointerType === 'mouse') {
			pointer = p;
			if (!hand) node.style.cursor = !link(e) && find(p, reach(e)) ? 'grab' : '';
		}
		if (hand?.id !== e.pointerId) return;
		hand.far = Math.max(hand.far, Math.hypot(p.x - aim.x, p.y - aim.y) + hand.far * 0.999);
		if (hand.far > 6 && !node.hasPointerCapture(e.pointerId)) node.setPointerCapture(e.pointerId);
		Object.assign(aim, p);
		trail = [...trail.filter((o) => e.timeStamp - o.t < 90), { ...p, t: e.timeStamp }];
	};
	let dragged = false;
	let blocked = false;
	const up = (e: PointerEvent) => {
		if (hand?.id !== e.pointerId) return;
		const { joint, thing, far } = hand;
		Composite.remove(engine.world, joint);
		thing.el.classList.remove('held');
		delete node.dataset.holding;
		node.style.cursor = '';
		hand = null;
		dragged = far > 6;
		if (dragged) {
			// It leaves the hand exactly as fast as the hand was going.
			const recent = trail.filter((o) => e.timeStamp - o.t < 90);
			const [a, b] = [recent[0], recent[recent.length - 1]];
			const ms = b ? e.timeStamp - a.t : 0;
			const per = ms > 8 ? 1000 / 60 / ms : 0;
			const v = per ? { x: (b.x - a.x) * per, y: (b.y - a.y) * per } : { x: 0, y: 0 };
			const speed = Math.hypot(v.x, v.y);
			const k = speed > FASTEST ? FASTEST / speed : 1;
			Body.setVelocity(thing.body, { x: v.x * k, y: v.y * k });
			// The small ones just glide on. What has a home is pulled back there after a while.
			thing.free = thing.home ? Math.min(1.4, speed / 18) : 3;
			if (speed > 8) sound.play('shuffle', Math.min(0.5, 0.15 + speed / 120), 1.1);
			return;
		}
		if (e.type !== 'pointerup' || thing.el.matches('a')) return;
		// Just a tap: it jumps, and a drifter turns into something else.
		heat(thing);
		Body.setVelocity(thing.body, { x: (Math.random() - 0.5) * 6, y: -9 });
		Body.setAngularVelocity(thing.body, (Math.random() - 0.5) * 0.35);
		if (!thing.home) {
			dress(thing.el);
			thing.morph = 1;
		}
		sound.play('pop', 0.45, thing.home ? 0.9 : 1.3);
	};
	const click = (e: MouseEvent) => {
		if (!dragged && !blocked) return;
		dragged = blocked = false;
		e.preventDefault();
		e.stopPropagation();
	};
	const leave = () => (pointer = null);
	const noGhost = (e: Event) => e.preventDefault();
	const fall = () => {
		falling = 4.5;
		for (const t of things) {
			heat(t);
			t.hot = 5;
			Body.setAngularVelocity(t.body, (Math.random() - 0.5) * 0.06);
		}
	};
	const wake = () => run();

	const stage = node;
	stage.addEventListener('pointerdown', down);
	stage.addEventListener('mousedown', press);
	stage.addEventListener('pointermove', move);
	stage.addEventListener('pointerup', up);
	stage.addEventListener('pointercancel', up);
	stage.addEventListener('pointerleave', leave);
	stage.addEventListener('click', click, true);
	stage.addEventListener('dragstart', noGhost);
	blobs[0]?.addEventListener('fall', fall);
	document.addEventListener('visibilitychange', wake);
	const sight = new IntersectionObserver(([e]) => {
		seen = e.isIntersecting;
		run();
	});
	sight.observe(node);
	const size = new ResizeObserver(() => {
		build();
		run();
	});
	size.observe(node);
	node.dataset.alive = '';

	return () => {
		cancelAnimationFrame(frame);
		sight.disconnect();
		size.disconnect();
		document.removeEventListener('visibilitychange', wake);
		stage.removeEventListener('mousedown', press);
		for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const)
			stage.removeEventListener(
				type,
				type === 'pointerdown' ? down : type === 'pointermove' ? move : up
			);
		for (const t of things) if (!t.home) t.el.remove();
		quiet();
	};
}
