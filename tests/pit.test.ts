import { expect, test } from '@playwright/test';
import { dice } from '../src/lib/demos/beacon';
import { CORNERS, Pit, type Kind } from '../src/lib/toys/pit';

test('shapes in the pit never end up inside each other or outside the box', () => {
	const kinds = Object.keys(CORNERS) as Kind[];
	const [w, h] = [310, 560];
	const pit = new Pit(w, h, undefined, dice(5));
	for (let i = 0; i < 19; i++)
		pit.add(kinds[i % kinds.length], 58 + (i % 5) * 10, 50 + (i % 3) * 105, -60 - i * 45);
	const run = (steps: number) => {
		for (let i = 0; i < steps && !pit.still; i++) pit.step();
	};
	run(2400);
	expect(pit.still).toBe(true);
	expect(pit.worst()).toBeLessThan(1.5);

	// Drag one all over the place, then shake the box the way scrolling does.
	const { x, y } = pit.pieces[3].body.position;
	pit.grab(pit.pieces[3], x, y);
	let worst = 0;
	for (let i = 0; i < 400; i++) {
		pit.drag(w * (0.5 + 0.45 * Math.sin(i / 20)), h * (0.5 + 0.45 * Math.cos(i / 15)));
		pit.step();
		worst = Math.max(worst, pit.worst());
	}
	pit.release();
	expect(worst).toBeLessThan(10);
	for (let i = 0; i < 300; i++) {
		pit.shake(2 * Math.cos(i / 11));
		pit.step();
	}
	run(3000);
	expect(pit.still).toBe(true);
	expect(pit.worst()).toBeLessThan(1.5);
	for (const { body } of pit.pieces) {
		expect(body.position.x).toBeGreaterThan(0);
		expect(body.position.x).toBeLessThan(w);
		expect(body.position.y).toBeLessThan(h);
	}
});
