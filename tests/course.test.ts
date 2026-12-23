import { expect, test } from '@playwright/test';
import {
	Boat,
	TOUCH,
	WORLD,
	findRoute,
	jostle,
	makeCourse,
	type Buoy
} from '../src/lib/demos/course';

const colours = ['red', 'green', 'yellow'] as const;

/** Small repeatable random number generator, so a failure can be run again. */
function random(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};
}

test('the boat finishes random courses without touching a buoy', () => {
	let courses = 0;
	for (let seed = 1; seed <= 150; seed++) {
		const next = random(seed);
		const home = { x: 2.2, y: 8 };
		const goals = [
			{ x: 14 + next() * 10, y: 2 + next() * 12 },
			{ x: 4 + next() * 18, y: 2 + next() * 12 }
		];
		const buoys: Buoy[] = [];
		for (let id = 0; id < 11; id++) {
			const b = { id, colour: colours[id % 3], x: 1.5 + next() * 23, y: 1.5 + next() * 13 };
			if ([home, ...goals].every((p) => Math.hypot(p.x - b.x, p.y - b.y) > 2.4)) buoys.push(b);
		}
		if (!findRoute(home, goals[0], buoys) || !findRoute(goals[0], goals[1], buoys)) continue;
		courses++;
		const boat = new Boat(home);
		boat.go();
		let closest = Infinity;
		for (let i = 0; i < 60 * 90 && boat.state !== 'done'; i++) {
			boat.step(1 / 60, buoys, goals);
			for (const b of buoys) closest = Math.min(closest, Math.hypot(boat.x - b.x, boat.y - b.y));
		}
		expect(boat.state, `seed ${seed}`).toBe('done');
		expect(closest, `seed ${seed}`).toBeGreaterThan(TOUCH * 0.82);
	}
	expect(courses).toBeGreaterThan(120);
});

test('the boat stops when a wall of buoys leaves no way through', () => {
	const wall: Buoy[] = Array.from({ length: 13 }, (_, id) => ({
		id,
		colour: 'red',
		x: 13,
		y: (id * WORLD.h) / 12
	}));
	const boat = new Boat({ x: 2.2, y: 8 });
	boat.go();
	for (let i = 0; i < 60 * 60; i++) boat.step(1 / 60, wall, [{ x: 23, y: 8 }]);
	expect(boat.state).toBe('blocked');
	expect(boat.x).toBeLessThan(13);
});

test('every shuffled course can be finished', () => {
	const home = { x: 2.2, y: 8 };
	for (let seed = 1; seed <= 150; seed++) {
		const course = makeCourse(home, random(seed));
		expect(course.goals, `seed ${seed}`).toHaveLength(4);
		const buoys = course.buoys.map((b, id) => ({ ...b, id }));
		const boat = new Boat(home);
		boat.go();
		let closest = Infinity;
		for (let i = 0; i < 60 * 90 && boat.state !== 'done'; i++) {
			boat.step(1 / 60, buoys, course.goals);
			for (const b of buoys) closest = Math.min(closest, Math.hypot(boat.x - b.x, boat.y - b.y));
		}
		expect(boat.state, `seed ${seed}`).toBe('done');
		expect(closest, `seed ${seed}`).toBeGreaterThan(TOUCH * 0.82);
	}
});

test('a boat that gets hit is knocked clear, sulks, and still finishes', () => {
	const goal = { x: 23, y: 8 };
	const boat = new Boat({ x: 2.2, y: 8 });
	boat.go();
	const buoy: Buoy = { id: 1, colour: 'red', x: 24, y: 2 };
	for (let i = 0; i < 200; i++) boat.step(1 / 60, [buoy], [goal]);
	Object.assign(buoy, { x: boat.x + 0.6, y: boat.y });
	boat.forget(1);
	boat.bump(buoy);
	expect(boat.anger).toBeGreaterThan(0);
	for (let i = 0; i < 60; i++) boat.step(1 / 60, [buoy], [goal]);
	expect(Math.hypot(boat.x - buoy.x, boat.y - buoy.y)).toBeGreaterThan(TOUCH);
	for (let i = 0; i < 60 * 40; i++) boat.step(1 / 60, [buoy], [goal]);
	expect(boat.state).toBe('done');
	expect(boat.anger).toBe(0);
});

test('a dragged buoy shoves the others along without ever overlapping them', () => {
	const next = random(5);
	const buoys: Buoy[] = makeCourse({ x: 2.2, y: 8 }, next).buoys.map((b, id) => ({ ...b, id }));
	const held = buoys[0];
	let moved = 0;
	let closest = Infinity;
	let outside = 0;
	for (let i = 0; i < 400; i++) {
		const from = { x: held.x, y: held.y };
		Object.assign(held, { x: 1 + next() * 24, y: 1 + next() * 14 });
		moved += jostle(buoys, held, from).length;
		for (const a of buoys) {
			if (a.x < 1 || a.y < 1 || a.x > WORLD.w - 1 || a.y > WORLD.h - 1) outside++;
			for (const b of buoys)
				if (a !== b) closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y));
		}
	}
	expect(outside).toBe(0);
	expect(closest).toBeGreaterThan(0.8);
	expect(moved).toBeGreaterThan(100);
});

test('a buoy hidden behind another is only noticed once it comes into view', () => {
	const buoys: Buoy[] = [
		{ id: 1, colour: 'red', x: 6, y: 8 },
		{ id: 2, colour: 'green', x: 10, y: 8 }
	];
	const boat = new Boat({ x: 2.2, y: 8 });
	boat.go();
	boat.step(1 / 60, buoys, [{ x: 20, y: 8 }]);
	expect([...boat.known.keys()]).toEqual([1]);
	for (let i = 0; i < 60 * 5; i++) boat.step(1 / 60, buoys, [{ x: 20, y: 8 }]);
	expect(boat.known.has(2)).toBe(true);
});

test('hit often enough the boat breaks, and then carries on', () => {
	const goal = { x: 23, y: 8 };
	const boat = new Boat({ x: 8, y: 8 });
	boat.go();
	for (let hit = 0; hit < 4; hit++) {
		expect(boat.broken).toBe(0);
		boat.bump({ x: boat.x + 0.5, y: boat.y });
		for (let i = 0; i < 60 * 2.6 && !boat.broken; i++) boat.step(1 / 60, [], [goal]);
	}
	expect(boat.broken).toBeGreaterThan(0);
	for (let i = 0; i < 60 * 30; i++) boat.step(1 / 60, [], [goal]);
	expect(boat.broken).toBe(0);
	expect(boat.state).toBe('done');
});
