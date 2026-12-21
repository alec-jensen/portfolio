import { expect, test } from '@playwright/test';
import { MeshBasicMaterial } from 'three';
import { Ducks, EDGE, Flock } from '../src/lib/demos/ducks';
import { WORLD } from '../src/lib/demos/course';
import { wave } from '../src/lib/demos/water';

/** A boat doing laps of the whole water at about its cruising speed. */
const lap = (t: number) => ({ x: Math.cos(t * 0.27) * 9, z: Math.sin(t * 0.41) * 5 });
const sail = (t: number) => {
	const a = lap(t);
	const b = lap(t + 0.01);
	return { ...a, speed: Math.hypot(b.x - a.x, b.z - a.z) / 0.01 };
};
const buoys = [
	{ x: -5, z: -2 },
	{ x: 0, z: 3 },
	{ x: 6, z: -3 },
	{ x: 4, z: 4 }
];

for (const fps of [20, 60, 144]) {
	test(`ducks get out of the way of a sailing boat at ${fps} fps`, () => {
		for (let seed = 1; seed <= 5; seed++) {
			const flock = new Flock(7, seed);
			const dt = 1 / fps;
			let splashes = 0;
			let flights = 0;
			let landings = 0;
			const near = flock.ducks.map(() => 0);
			let longest = 0;
			let floating = 0;
			let crowded = 0;
			let flockUp = 0;
			let last = flock.ducks.map((d) => ({ x: d.x, y: d.y, z: d.z, state: d.state }));
			for (let frame = 0; frame < 240 * fps; frame++) {
				const t = frame * dt;
				const boat = sail(t);
				flock.update(t, dt, boat, buoys, () => splashes++);
				if (flock.ducks.filter((d) => d.state === 'fly').length > 3) flockUp++;
				flock.ducks.forEach((d, i) => {
					// Plain checks: an expect() per duck per frame makes the run many times slower.
					const where = `seed ${seed}, frame ${frame}, duck ${i}`;
					const numbers = [d.x, d.y, d.z, d.heading, d.speed, d.flap, d.dip, d.shake, d.bank];
					if (!numbers.every(Number.isFinite)) throw new Error(`not a number: ${where}`);
					if (
						Math.abs(d.x) > WORLD.w / 2 - EDGE + 1e-6 ||
						Math.abs(d.z) > WORLD.h / 2 - EDGE + 1e-6
					)
						throw new Error(`out of the water: ${where}`);
					const before = last[i];
					if (frame) {
						const moved = Math.hypot(d.x - before.x, d.y - before.y, d.z - before.z);
						if (moved > 16 * dt) throw new Error(`jumped ${moved}: ${where}`);
					}
					if (before.state !== 'fly' && d.state === 'fly') flights++;
					if (before.state === 'fly' && d.state !== 'fly') landings++;
					if (d.state !== 'fly') {
						if (Math.abs(d.y - wave(d.x, d.z, t)) > 0.13) throw new Error(`not afloat: ${where}`);
						floating++;
						for (const o of buoys) if (Math.hypot(d.x - o.x, d.z - o.z) < 1.2) crowded++;
					}
					const close = d.state !== 'fly' && Math.hypot(d.x - boat.x, d.z - boat.z) < 1.6;
					near[i] = close ? near[i] + dt : 0;
					longest = Math.max(longest, near[i]);
					last[i] = { x: d.x, y: d.y, z: d.z, state: d.state };
				});
			}
			expect(flights).toBeGreaterThan(20);
			expect(landings).toBeGreaterThanOrEqual(flights - 7);
			expect(flockUp / (240 * fps), `seed ${seed}`).toBeLessThan(0.1);
			expect(splashes).toBe(flights + landings);
			expect(longest, `seed ${seed}`).toBeLessThan(0.5);
			expect(crowded / floating, `seed ${seed}`).toBeLessThan(0.02);
		}
	});
}

test('a stopped boat only startles the ducks right beside it, and no time means no movement', () => {
	const flock = new Flock();
	const far = { x: 100, z: 100, speed: 0 };
	flock.update(0, 1 / 60, far, [], () => {});
	const [duck] = flock.ducks;
	const beside = (d: number) => ({ x: duck.x + d, z: duck.z, speed: 0 });
	flock.update(0, 1 / 60, beside(2), [], () => {});
	expect(duck.state).toBe('paddle');
	const still = { x: duck.x, z: duck.z };
	flock.update(0, 0, beside(0), [], () => {});
	expect({ x: duck.x, z: duck.z }).toEqual(still);
	expect(duck.state).toBe('paddle');
	flock.update(0, 1 / 60, beside(0), [], () => {});
	expect(duck.state).toBe('fly');
});

test('a buoy dropped on a duck nudges it out smoothly', () => {
	const flock = new Flock(1);
	const far = { x: 100, z: 100, speed: 0 };
	flock.update(0, 0, far, [], () => {});
	const [duck] = flock.ducks;
	const buoy = { x: duck.x, z: duck.z };
	for (let i = 1; i < 300; i++) {
		const before = { x: duck.x, z: duck.z };
		flock.update(i / 60, 1 / 60, far, [buoy], () => {});
		expect(Math.hypot(duck.x - before.x, duck.z - before.z)).toBeLessThan(0.1);
	}
	expect(Math.hypot(duck.x - buoy.x, duck.z - buoy.z)).toBeGreaterThan(1.3);
});

test('a duck hit by the held buoy gets angry, flies off and lands calm, at any edge', () => {
	const far = { x: 100, z: 100, speed: 0 };
	for (const corner of [false, true]) {
		const flock = new Flock(1);
		flock.update(0, 0, far, [], () => {});
		const [duck] = flock.ducks;
		if (corner) Object.assign(duck, { x: WORLD.w / 2 - EDGE, z: WORLD.h / 2 - EDGE });
		// Dragged in slowly, slower than the duck can slide: it must still connect.
		const held = { x: duck.x - 2, z: duck.z };
		let frame = 0;
		while (duck.state !== 'angry' && frame < 300) {
			held.x += 1 / 60;
			flock.update(++frame / 60, 1 / 60, far, [held], () => {}, held);
		}
		expect(duck.state).toBe('angry');
		// The buoy now rests where it hit: one bout of temper, not one per frame.
		const states: string[] = [duck.state];
		for (let i = 0; i < 60 * 12; i++) {
			flock.update(++frame / 60, 1 / 60, far, [held], () => {}, held);
			expect(Math.abs(duck.x)).toBeLessThanOrEqual(WORLD.w / 2 - EDGE);
			expect(Math.abs(duck.z)).toBeLessThanOrEqual(WORLD.h / 2 - EDGE);
			if (duck.state !== states.at(-1)) states.push(duck.state);
		}
		expect(states.slice(0, 3)).toEqual(['angry', 'fly', 'skid']);
		expect(states.filter((s) => s === 'angry')).toHaveLength(1);
		expect(duck.anger).toBeLessThan(0.05);
	}
});

test('with no boat about, some ducks fly for fun but never most of them', () => {
	const flock = new Flock();
	const far = { x: 100, z: 100, speed: 0 };
	const seconds = [0, 0, 0, 0, 0, 0, 0, 0];
	for (let i = 0; i < 60 * 180; i++) {
		flock.update(i / 60, 1 / 60, far, buoys, () => {});
		seconds[flock.ducks.filter((d) => d.state === 'fly').length] += 1 / 60;
	}
	expect(seconds[1] + seconds[2]).toBeGreaterThan(120);
	expect(seconds.slice(3).reduce((a, b) => a + b)).toBe(0);
});

test('the models follow the flock', () => {
	const ducks = new Ducks(() => new MeshBasicMaterial());
	ducks.update(1, 1 / 60, { x: 0, z: 0, speed: 2 }, buoys, () => {});
	expect(ducks.group.children).toHaveLength(7);
	expect(ducks.spots()).toHaveLength(7);
	for (const duck of ducks.group.children) {
		let meshes = 0;
		duck.traverse((o) => (meshes += 'isMesh' in o ? 1 : 0));
		expect(meshes).toBeLessThanOrEqual(14);
	}
	ducks.spots().forEach((s, i) => {
		expect(ducks.group.children[i].position.x).toBe(s.x);
		expect(Number.isFinite(s.y)).toBe(true);
	});
});
