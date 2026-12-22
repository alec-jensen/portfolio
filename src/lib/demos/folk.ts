/** The people in the Beacon town: big heads, short legs, and nobody quite the same. They look towards +z. */
import {
	BoxGeometry,
	CapsuleGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	SphereGeometry,
	TorusGeometry
} from 'three';
import { ball, box, make, tube } from './city';
import { Parts, outline } from './ink';

const SKIN = ['#ffd3a8', '#e0a273', '#9a6544', '#f3bf92', '#784d37', '#cc8b5e'];
const HAIR = ['#3a241b', '#7a4629', '#f0bd57', '#23232b', '#c05c33', '#a9a5a0'];
const TOPS = [
	'#ffb52e',
	'#4fb0e0',
	'#f0503a',
	'#9a86dd',
	'#fff3e2',
	'#46b57a',
	'#f58fa6',
	'#ffe06b'
];
const LEGS = ['#3f6590', '#5c5048', '#34454e', '#7e9468', '#94705a'];
const SHOES = ['#fff3e2', '#f0503a', '#27363d'];
const of = <T>(list: T[], n: number) => list[n % list.length];

export interface Pose {
	/** Where they are in a step. */
	walk: number;
	/** From standing still, 0, to walking, 1. */
	stride: number;
	/** Holds the phone up. */
	reads: boolean;
	flails: boolean;
	phone: string;
}

export class Body {
	group = new Group();
	private top = new Group();
	private legs: Mesh[] = [];
	private arms: Mesh[] = [];
	private phone: Mesh<BoxGeometry, MeshBasicMaterial>;

	constructor(id: number, stencil: number) {
		const skin = of(SKIN, id * 5 + 1);
		const hair = of(HAIR, id * 7 + 3);
		const shirt = of(TOPS, id * 3);
		const style = (id * 5 + 2) % 6;

		const p = new Parts();
		// Coat, collar and a stripe or a zip.
		p.add(new CapsuleGeometry(0.19, 0.2, 6, 16).scale(1.08, 1, 0.86), shirt, 0, 0.56, 0);
		tube(p, shirt, 0, 0.35, 0, 0.235, 0.17, 0.2);
		if (id % 4 === 1)
			p.add(
				new TorusGeometry(0.185, 0.03, 8, 22).rotateX(Math.PI / 2).scale(1.1, 1, 0.9),
				'#ffffff',
				0,
				0.55,
				0
			);
		else if (id % 4 === 2) box(p, '#ffffff', 0, 0.38, 0.165, 0.045, 0.34, 0.03);
		if (id % 5 === 0) {
			box(p, of(TOPS, id * 3 + 4), 0, 0.42, -0.23, 0.3, 0.34, 0.16);
			box(p, of(TOPS, id * 3 + 4), 0, 0.42, -0.31, 0.2, 0.15, 0.08);
		}
		// Head.
		ball(p, skin, 0, 1.02, 0, 0.265, 0.95);
		for (const s of [-1, 1]) {
			ball(p, skin, s * 0.262, 1.0, 0, 0.055);
			p.add(new SphereGeometry(0.036, 10, 8).scale(1, 1.4, 0.6), '#1d2a30', s * 0.095, 1.03, 0.247);
			p.add(
				new SphereGeometry(0.042, 10, 8).scale(1, 0.7, 0.4),
				'#f59a86',
				s * 0.155,
				0.955,
				0.212
			);
		}
		p.add(
			new TorusGeometry(0.045, 0.012, 6, 12, Math.PI).rotateZ(Math.PI),
			'#7d3328',
			0,
			0.95,
			0.253
		);
		// Hair, or something on top of it.
		const cap = (paint: string, r: number, low: number, back = -0.02) =>
			p.add(
				new SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, low).rotateX(-0.32),
				paint,
				0,
				1.03,
				back
			);
		if (style === 3) {
			for (let i = 0; i < 9; i++) {
				const a = (i / 9) * Math.PI * 2;
				ball(
					p,
					hair,
					Math.cos(a) * 0.2,
					1.17 - Math.max(0, -Math.sin(a)) * 0.1,
					Math.sin(a) * 0.17 - 0.05,
					0.12
				);
			}
			ball(p, hair, 0, 1.27, -0.03, 0.17);
		} else {
			cap(hair, 0.293, 1.5);
			if (style === 1)
				p.add(new CapsuleGeometry(0.2, 0.2, 6, 16).scale(1.18, 1, 0.55), hair, 0, 0.9, -0.17);
			if (style === 2) ball(p, hair, 0, 1.36, -0.08, 0.12);
			if (style === 0) ball(p, hair, 0.09, 1.25, 0.16, 0.1, 0.7);
		}
		if (style === 4) {
			const hat = of(TOPS, id * 3 + 2);
			cap(hat, 0.312, 1.36);
			p.add(new BoxGeometry(0.34, 0.035, 0.2), hat, 0, 1.13, 0.31);
		} else if (style === 5) {
			const hat = of(TOPS, id * 3 + 2);
			cap(hat, 0.312, 1.42);
			p.add(
				new TorusGeometry(0.285, 0.048, 8, 24).rotateX(Math.PI / 2 - 0.32),
				'#fff3e2',
				0,
				1.09,
				-0.01
			);
			ball(p, '#fff3e2', 0, 1.36, -0.11, 0.075);
		}
		this.top.add(make(p, false, true));

		for (const s of [-1, 1]) {
			const leg = new Parts();
			leg.add(new CapsuleGeometry(0.078, 0.2, 5, 12), of(LEGS, id * 2 + 1), 0, -0.13, 0);
			leg.add(new SphereGeometry(0.095, 12, 8).scale(1, 0.72, 1.45), of(SHOES, id), 0, -0.28, 0.04);
			const mesh = make(leg, false, true);
			mesh.position.set(s * 0.105, 0.35, 0);
			this.legs.push(mesh);
			this.group.add(mesh);

			const arm = new Parts();
			arm.add(new CapsuleGeometry(0.062, 0.2, 5, 12), shirt, 0, -0.12, 0);
			ball(arm, skin, 0, -0.27, 0, 0.068);
			const limb = make(arm, false, true);
			limb.position.set(s * 0.235, 0.7, 0);
			this.arms.push(limb);
			this.top.add(limb);
		}
		this.group.add(this.top);
		this.phone = new Mesh(
			new BoxGeometry(0.12, 0.2, 0.035),
			new MeshBasicMaterial({ color: '#4a6a76' })
		);
		this.phone.position.set(0, -0.32, 0.05);
		this.phone.rotation.x = 1.2;
		this.arms[1].add(this.phone);
		outline(this.group, stencil);
	}

	pose({ walk, stride, reads, flails, phone }: Pose) {
		const swing = Math.sin(walk) * stride;
		this.legs.forEach((leg, i) => (leg.rotation.x = swing * (i ? 0.75 : -0.75)));
		const [left, right] = this.arms;
		if (flails) {
			left.rotation.set(0, 0, -2.3 + Math.sin(walk * 1.7) * 0.45);
			right.rotation.set(0, 0, 2.3 + Math.sin(walk * 1.7 + 1) * 0.45);
		} else {
			left.rotation.set(swing * 0.7, 0, -0.14);
			if (reads) right.rotation.set(-1.45, -0.42, 0.05);
			else right.rotation.set(-swing * 0.7, 0, 0.14);
		}
		this.top.position.y = Math.abs(Math.cos(walk)) * 0.035 * stride;
		this.top.rotation.z = swing * 0.05;
		// Everybody looks up a little, or nobody would see a face from here.
		this.top.rotation.x = -0.16;
		this.phone.material.color.set(phone);
	}
}
