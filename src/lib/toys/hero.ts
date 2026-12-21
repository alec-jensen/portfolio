/**
 * The hero as a toy box. Every letter and both big shapes sit on a spring that pulls them home, smaller shapes drift
 * around between them, and everything can be grabbed and thrown.
 */
import Matter from 'matter-js';
import { listen } from '$lib/demos/audio.svelte';
import { Sound } from '$lib/demos/sound';

const { Bodies, Body, Composite, Constraint, Engine, Events, Query } = Matter;

const WALL = 1;
const HOME = 2;
const DRIFT = 4;
/** Whatever is being held or was just thrown. Only that runs into everything. */
const HOT = 8;
const TEXT = 16;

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
}

export function play(node: HTMLElement) {
	const sound = new Sound(['bonk', 'pop', 'shuffle']);
	const quiet = listen(sound, node);
	const letters = [...node.querySelectorAll<HTMLElement>('h1 i')];
	const blobs = [...node.querySelectorAll<HTMLElement>('.blob')];
	const text = node.querySelector('p')!;
	let engine = Engine.create({ positionIterations: 8, velocityIterations: 6 });
	let things: Thing[] = [];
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

	const filter = (category: number, mask: number) => ({ category, mask, group: 0 });
	const calm = (t: Thing) =>
		t.home ? filter(HOME, WALL | DRIFT | HOT) : filter(DRIFT, WALL | HOME | DRIFT | HOT | TEXT);
	function heat(t: Thing) {
		t.hot = 1.6;
		t.body.collisionFilter = filter(HOT, WALL | HOME | DRIFT | HOT | TEXT);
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
			if (t.home) t.el.style.transform = '';
			else t.el.remove();
		}
		things = [];
		engine = Engine.create({ positionIterations: 8, velocityIterations: 6 });
		engine.gravity.y = 0;
		Events.on(engine, 'collisionStart', bump);

		const still = { isStatic: true, restitution: 0.6 };
		const T = 300;
		const wall = { ...still, collisionFilter: filter(WALL, 0xffff) };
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
				{ ...still, collisionFilter: filter(TEXT, DRIFT | HOT) }
			)
		]);

		const add = (el: HTMLElement, body: Matter.Body, home: boolean) => {
			const t: Thing = {
				el,
				body,
				home: home ? { x: body.position.x, y: body.position.y } : null,
				size: 0,
				hot: 0,
				phase: Math.random() * 100
			};
			body.collisionFilter = calm(t);
			things.push(t);
			Composite.add(engine.world, body);
			return t;
		};
		const measure = document.createElement('canvas').getContext('2d')!;
		for (const el of letters) {
			const r = el.getBoundingClientRect();
			const style = getComputedStyle(el);
			measure.font = `800 ${style.fontSize} ${style.fontFamily}`;
			const ink = measure.measureText(el.textContent ?? '');
			const high = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
			// The baseline: the box of an inline letter is centred on its line.
			const base =
				r.top +
				r.height / 2 +
				(ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 -
				box.top;
			const cy = base + (ink.actualBoundingBoxDescent - ink.actualBoundingBoxAscent) / 2;
			add(
				el,
				Bodies.rectangle(r.left - box.left + r.width / 2, cy, r.width * 0.88, high * 0.96, {
					chamfer: { radius: Math.min(r.width, high) * 0.2 },
					density: 0.002,
					restitution: 0.5,
					friction: 0.02
				}),
				true
			);
		}
		for (const el of blobs) {
			const x = el.offsetParent as HTMLElement;
			const r = x.getBoundingClientRect();
			const cx = r.left - box.left + r.width / 2;
			const cy = r.top - box.top + r.height / 2;
			const options = { density: 0.0016, restitution: 0.55, friction: 0.02 };
			add(
				el,
				Math.abs(r.width - r.height) < 8
					? Bodies.circle(cx, cy, r.width / 2, options, 36)
					: Bodies.rectangle(cx, cy, r.width * 0.97, r.height * 0.97, {
							...options,
							chamfer: { radius: r.height * 0.42 }
						}),
				true
			);
		}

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
				Bodies.circle(spot.x, spot.y, size / 2, {
					density: 0.0011,
					restitution: 0.85,
					friction: 0.01,
					frictionAir: 0.006
				}),
				false
			);
			t.size = size;
			taken.push(t.body);
		}
		draw();
	}

	function bump(e: Matter.IEventCollision<Matter.Engine>) {
		for (const { bodyA: a, bodyB: b } of e.pairs) {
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
		for (const { body, el, home, size } of things) {
			const { x, y } = body.position;
			if (!home) {
				el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${body.angle}rad)`;
				continue;
			}
			const dx = x - home.x;
			const dy = y - home.y;
			const away = Math.abs(dx) + Math.abs(dy) + Math.abs(body.angle) * 60 > 0.15;
			el.style.transform = away ? `translate(${dx}px, ${dy}px) rotate(${body.angle}rad)` : '';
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
			const { body, home } = t;
			const { x, y } = body.position;
			let vx = body.velocity.x;
			let vy = body.velocity.y;
			if (t.hot) {
				t.hot = Math.max(0, t.hot - dt);
				if (!t.hot) body.collisionFilter = calm(t);
			}
			const held = hand?.thing === t;
			if (home && !held && !falling) {
				vx = vx * 0.955 + (home.x - x) * 0.0062;
				vy = vy * 0.955 + (home.y - y) * 0.0062;
				Body.setAngularVelocity(
					body,
					body.angularVelocity * 0.94 -
						Math.atan2(Math.sin(body.angle), Math.cos(body.angle)) * 0.006
				);
			} else if (!home && !held && !falling) {
				// A slow current that is different everywhere.
				vx += Math.sin(time * 0.31 + t.phase + y * 0.004) * 0.006;
				vy += Math.cos(time * 0.27 + t.phase * 1.7 + x * 0.004) * 0.006;
				if (pointer && !hand) {
					const dx = x - pointer.x;
					const dy = y - pointer.y;
					const d = Math.hypot(dx, dy) || 1;
					const reach = t.size / 2 + 110;
					if (d < reach) {
						const push = (1 - d / reach) * 0.24;
						vx += (dx / d) * push;
						vy += (dy / d) * push;
					}
				}
			}
			const speed = Math.hypot(vx, vy);
			const most = held ? 22 : 18;
			const k = speed > most ? most / speed : 1;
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
				Body.setVelocity(from.body, { x: (dx / d) * 5, y: (dy / d) * 5 });
			}
		}
		Engine.update(engine, 1000 / 120);
	}

	function tick(now: number) {
		frame = 0;
		spare = Math.min(0.05, spare + (now - last) / 1000);
		last = now;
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
	const down = (e: PointerEvent) => {
		if (hand || e.button) return;
		const el = (e.target as Element).closest('h1 i, .blob, .drifter');
		const thing = things.find((t) => t.el === el);
		if (!thing) return;
		const p = at(e);
		Object.assign(aim, p);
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
	};
	const move = (e: PointerEvent) => {
		const p = at(e);
		if (e.pointerType === 'mouse') pointer = p;
		if (hand?.id !== e.pointerId) return;
		hand.far = Math.max(hand.far, Math.hypot(p.x - aim.x, p.y - aim.y) + hand.far * 0.999);
		if (hand.far > 6 && !node.hasPointerCapture(e.pointerId)) node.setPointerCapture(e.pointerId);
		Object.assign(aim, p);
	};
	let dragged = false;
	const up = (e: PointerEvent) => {
		if (hand?.id !== e.pointerId) return;
		const { joint, thing, far } = hand;
		Composite.remove(engine.world, joint);
		thing.el.classList.remove('held');
		hand = null;
		dragged = far > 6;
		if (dragged) {
			if (thing.body.speed > 6) sound.play('shuffle', 0.35, 1.1);
			return;
		}
		if (e.type !== 'pointerup' || thing.el.matches('a')) return;
		// Just a tap: it jumps, and a drifter turns into something else.
		heat(thing);
		Body.setVelocity(thing.body, { x: (Math.random() - 0.5) * 6, y: -9 });
		Body.setAngularVelocity(thing.body, (Math.random() - 0.5) * 0.35);
		if (!thing.home) dress(thing.el);
		sound.play('pop', 0.45, thing.home ? 0.9 : 1.3);
	};
	const click = (e: MouseEvent) => {
		if (!dragged) return;
		dragged = false;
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
		for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const)
			stage.removeEventListener(
				type,
				type === 'pointerdown' ? down : type === 'pointermove' ? move : up
			);
		for (const t of things) if (!t.home) t.el.remove();
		quiet();
	};
}
