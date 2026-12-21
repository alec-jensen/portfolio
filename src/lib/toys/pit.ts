/** The physics of the tool pit. Every shape collides by the outline it is drawn with. */
import Matter from 'matter-js';

const {
	Bodies,
	Body,
	Bounds,
	Collision,
	Composite,
	Constraint,
	Engine,
	Events,
	Sleeping,
	Vertices
} = Matter;

/** Corner radii as a share of the width: top left, top right, bottom right, bottom left. */
export const CORNERS = {
	circle: [0.5, 0.5, 0.5, 0.5],
	squircle: [0.34, 0.34, 0.34, 0.34],
	drop: [0.5, 0.14, 0.5, 0.5],
	arch: [0.5, 0.5, 0.2, 0.2],
	leaf: [0.18, 0.5, 0.18, 0.5]
};
export type Kind = keyof typeof CORNERS;

export interface Piece {
	body: Matter.Body;
	/** From the middle of the picture to the centre of mass. */
	off: { x: number; y: number };
	/** Has fallen all the way in, so the lid holds it too. */
	inside: boolean;
}

/** The outline of a rounded box around (0, 0). */
function outline(kind: Kind, side: number) {
	const [tl, tr, br, bl] = CORNERS[kind].map((c) => c * side);
	const h = side / 2;
	const points: { x: number; y: number }[] = [];
	const corner = (x: number, y: number, r: number, from: number) => {
		for (let i = 0; i <= 7; i++) {
			const a = from + ((i / 7) * Math.PI) / 2;
			points.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
		}
	};
	corner(-h + tl, -h + tl, tl, Math.PI);
	corner(h - tr, -h + tr, tr, -Math.PI / 2);
	corner(h - br, h - br, br, 0);
	corner(-h + bl, h - bl, bl, Math.PI / 2);
	return points.filter((p, i) => {
		const q = points[(i + 1) % points.length];
		return Math.hypot(p.x - q.x, p.y - q.y) > 0.5;
	});
}

export class Pit {
	pieces: Piece[] = [];
	private engine = Engine.create({
		enableSleeping: true,
		positionIterations: 14,
		velocityIterations: 10
	});
	private hand: Matter.Constraint | null = null;
	private aim = { x: 0, y: 0 };
	private lid: Matter.Body;

	constructor(
		private w: number,
		private h: number,
		/** Called when two things meet: how hard (0 to 1), and the size of the smaller one. */
		hit: (force: number, size: number) => void = () => {}
	) {
		this.engine.gravity.scale = 0.0021;
		const wall = { isStatic: true, friction: 0.4 };
		const T = 400;
		this.lid = Bodies.rectangle(w / 2, -T / 2, w + T * 2, T, wall);
		Composite.add(this.engine.world, [
			Bodies.rectangle(w / 2, h + T / 2, w + T * 2, T, wall),
			Bodies.rectangle(-T / 2, h / 2 - 2000, T, h + 6000, wall),
			Bodies.rectangle(w + T / 2, h / 2 - 2000, T, h + 6000, wall)
		]);
		Events.on(this.engine, 'collisionStart', (e) => {
			for (const { bodyA: a, bodyB: b, collision } of e.pairs) {
				const n = collision.normal;
				const speed = Math.abs(
					(a.velocity.x - b.velocity.x) * n.x + (a.velocity.y - b.velocity.y) * n.y
				);
				const sizes = [a, b]
					.filter((x) => !x.isStatic)
					.map((x) => x.circleRadius || Math.sqrt(x.area));
				if (speed > 1.1) hit(Math.min(1, speed / 14), Math.min(...sizes));
			}
		});
		Events.on(this.engine, 'beforeUpdate', () => {
			for (const { body } of this.pieces) {
				if (body.isSleeping) continue;
				// Pulled upright, so that the words can always be read.
				Body.setAngularVelocity(body, body.angularVelocity * 0.93 - body.angle * 0.012);
				if (body.speed > 24) Body.setSpeed(body, 24);
			}
		});
	}

	add(kind: Kind, side: number, x: number, y: number, angle = 0) {
		const points = outline(kind, side);
		const off = Vertices.centre(points as Matter.Vector[]);
		const body = Bodies.fromVertices(x + off.x, y + off.y, [points], {
			friction: 0.25,
			frictionStatic: 0.5,
			frictionAir: 0.012,
			restitution: 0.24,
			density: 0.001,
			slop: 0.02,
			sleepThreshold: 45
		});
		Body.setAngle(body, angle);
		const piece = { body, off, inside: false };
		this.pieces.push(piece);
		Composite.add(this.engine.world, body);
		return piece;
	}

	step() {
		if (this.hand) {
			// The hand has a top speed, so a wild swipe can't force anything through its neighbours.
			const { pointA } = this.hand;
			const dx = this.aim.x - pointA.x;
			const dy = this.aim.y - pointA.y;
			const k = Math.min(1, 12 / (Math.hypot(dx, dy) || 1));
			pointA.x += dx * k;
			pointA.y += dy * k;
			const held = this.hand.bodyB!;
			if (held.speed > 12) Body.setSpeed(held, 12);
		}
		Engine.update(this.engine, 1000 / 120);
		if (!this.still) this.separate();
		let waiting = false;
		for (const p of this.pieces) {
			if (!p.inside && p.body.bounds.min.y > 1) p.inside = true;
			waiting ||= !p.inside;
			const { x, y } = p.body.position;
			// Nothing gets lost, whatever happens.
			if (x < -40 || x > this.w + 40 || y > this.h + 40) {
				Body.setPosition(p.body, { x: this.w / 2, y: 60 });
				Body.setVelocity(p.body, { x: 0, y: 0 });
			}
		}
		if (!waiting && !Composite.get(this.engine.world, this.lid.id, 'body'))
			Composite.add(this.engine.world, this.lid);
	}

	/** The solver lets things sink into each other when they are squeezed. This doesn't. */
	private separate() {
		const move = (body: Matter.Body, x: number, y: number) =>
			Body.setPosition(body, { x: body.position.x + x, y: body.position.y + y });
		for (let pass = 0; pass < 40; pass++) {
			let worst = 0;
			for (let i = 0; i < this.pieces.length; i++) {
				const a = this.pieces[i].body;
				for (let k = i + 1; k < this.pieces.length; k++) {
					const b = this.pieces[k].body;
					if (!Bounds.overlaps(a.bounds, b.bounds)) continue;
					const hit = Collision.collides(a, b);
					if (!hit || hit.depth < 1) continue;
					worst = Math.max(worst, hit.depth);
					const { x, y } = hit.normal;
					const way =
						x * (b.position.x - a.position.x) + y * (b.position.y - a.position.y) < 0 ? -1 : 1;
					// What is being held gives way most: the hand can push the pile, not squash it.
					const held = this.hand?.bodyB;
					const share = a === held ? 0.85 : b === held ? 0.15 : 0.5;
					const by = (hit.depth + 0.05) * way;
					move(a, -x * by * share, -y * by * share);
					move(b, x * by * (1 - share), y * by * (1 - share));
				}
			}
			for (const { body, inside } of this.pieces) {
				// Measured from the corners, as the bounds that come with a body look ahead.
				const { min, max } = Bounds.create(body.vertices);
				const x = min.x < 0 ? -min.x : max.x > this.w ? this.w - max.x : 0;
				const y = max.y > this.h ? this.h - max.y : inside && min.y < 0 ? -min.y : 0;
				if (x || y) move(body, x, y);
			}
			if (worst < 1) return;
		}
	}

	get still() {
		return !this.hand && this.pieces.every((p) => p.body.isSleeping);
	}

	/** The box itself just sped up or slowed down by this much, in pixels a step. What is in it stays behind and meets the walls. */
	shake(change: number) {
		for (const { body, inside } of this.pieces) {
			if (!inside) continue;
			Sleeping.set(body, false);
			Body.setVelocity(body, {
				x: body.velocity.x + (Math.random() - 0.5) * Math.abs(change) * 0.3,
				y: body.velocity.y - change
			});
			Body.setAngularVelocity(
				body,
				body.angularVelocity + (Math.random() - 0.5) * Math.abs(change) * 0.004
			);
		}
	}

	wake() {
		for (const p of this.pieces) Sleeping.set(p.body, false);
	}

	/** Takes hold of a piece at a point of the box. It is pulled along, so it can't go through anything. */
	grab(piece: Piece, x: number, y: number) {
		this.wake();
		this.aim = { x, y };
		const { body } = piece;
		this.hand = Constraint.create({
			pointA: { x, y },
			bodyB: body,
			pointB: { x: x - body.position.x, y: y - body.position.y },
			length: 0,
			stiffness: 0.06,
			damping: 0.1
		});
		Composite.add(this.engine.world, this.hand);
	}

	drag(x: number, y: number) {
		this.aim = { x, y };
	}

	/** Lets go, and returns how fast it was going. */
	release() {
		if (!this.hand) return 0;
		const speed = this.hand.bodyB?.speed ?? 0;
		Composite.remove(this.engine.world, this.hand);
		this.hand = null;
		return speed;
	}

	/** How deep the worst two pieces are inside each other, in pixels. For testing. */
	worst() {
		let most = 0;
		this.pieces.forEach((a, i) => {
			for (const b of this.pieces.slice(i + 1)) {
				const c = Matter.Collision.collides(a.body, b.body);
				if (c) most = Math.max(most, c.depth);
			}
		});
		return most;
	}
}
