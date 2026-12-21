/** Something that lives under the course. */
import { Group, SphereGeometry, TorusGeometry, type Mesh } from 'three';
import { WORLD } from './course';
import { Parts } from './ink';
import { wave } from './water';

const SKIN = '#3f8f7a';
const BELLY = '#8fd0a8';
const TIME = 13;

export class Nessie {
	readonly group = new Group();
	private parts: Mesh[] = [];
	private from = 0;
	private side = 1;

	constructor() {
		const head = new Parts()
			.add(new TorusGeometry(0.5, 0.17, 12, 20, Math.PI * 0.62), SKIN, -0.3, 0.35, 0)
			.add(new SphereGeometry(0.27, 16, 12).scale(1.35, 0.85, 0.9), SKIN, 0.32, 0.72, 0)
			.add(new SphereGeometry(0.13, 12, 10).scale(1.2, 0.7, 1.2), BELLY, 0.58, 0.66, 0)
			.add(new SphereGeometry(0.075, 10, 8), '#ffffff', 0.36, 0.9, 0.15)
			.add(new SphereGeometry(0.075, 10, 8), '#ffffff', 0.36, 0.9, -0.15)
			.add(new SphereGeometry(0.045, 8, 6), '#16252b', 0.4, 0.92, 0.185)
			.add(new SphereGeometry(0.045, 8, 6), '#16252b', 0.4, 0.92, -0.185);
		this.parts.push(head.build());
		[0.52, 0.42, 0.28].forEach((r) => {
			const hump = new Parts().add(new TorusGeometry(r, r * 0.42, 12, 24, Math.PI), SKIN, 0, 0, 0);
			this.parts.push(hump.build());
		});
		this.group.add(...this.parts);
		this.group.visible = false;
	}

	rise(t: number) {
		if (this.group.visible) return false;
		this.from = t;
		this.side = Math.random() < 0.5 ? -1 : 1;
		this.group.visible = true;
		return true;
	}

	update(t: number) {
		if (!this.group.visible) return;
		const a = (t - this.from) / TIME;
		if (a >= 1) {
			this.group.visible = false;
			return;
		}
		// Up, across the far side, and down again.
		const up = Math.min(1, Math.min(a, 1 - a) * 7);
		this.parts.forEach((p, i) => {
			const x = (a - 0.5) * WORLD.w * 0.8 - i * 1.05 + (i ? -0.1 : 0.35);
			const z = -WORLD.h / 2 + 1.4 + Math.sin(t * 0.9 - i * 0.7) * 0.35;
			p.position.set(
				x * this.side,
				wave(x * this.side, z, t) - 1.5 * (1 - up) + Math.sin(t * 2.6 - i * 1.1) * 0.14 - 0.08,
				z
			);
			p.rotation.y = this.side > 0 ? 0 : Math.PI;
		});
	}
}
