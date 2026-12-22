import { expect, test } from '@playwright/test';
import { MAX_HOPS, RANGE, Town, dice } from '../src/lib/demos/beacon';

test('an SOS always gets out through phones that are close, and a firetruck comes', () => {
	const times: number[] = [];
	for (let seed = 0; seed < 60; seed++) {
		const town = seed % 2 ? new Town(7, 3, dice(seed)) : new Town(3, 4, dice(seed));
		town.start();
		let time = 0;
		let fell = { x: 0, y: 0 };
		const run = (until: () => boolean) => {
			for (let i = 0; i < 60 * 240 && !until(); i++, time += 1 / 60) town.step(1 / 60);
			expect(until(), `seed ${seed}`).toBe(true);
		};
		run(() => !!town.sender);
		expect(town.towers.some((t) => t.up)).toBe(false);
		fell = { x: town.sender!.x, y: town.sender!.y };
		time = 0;
		run(() => town.done >= 0);
		times.push(time);
		expect(town.route[0]).toBe(town.sender);
		// It has to be passed on a few times, and nobody carries it most of the way.
		expect(town.route.length, `seed ${seed}`).toBeGreaterThan(3);
		const legs = town.route.map(({ copy }, i) => {
			const next = town.route[i + 1]?.copy;
			const path = [copy!.got, ...(next ? copy!.path.slice(0, next.left) : copy!.path)];
			return path.reduce(
				(sum, p, k) => (k ? sum + Math.hypot(p.x - path[k - 1].x, p.y - path[k - 1].y) : 0),
				0
			);
		});
		expect(Math.max(...legs), `seed ${seed}`).toBeLessThan(280);
		expect(town.goal).toBe(town.house);
		const last = town.route.at(-1)!;
		expect(Math.hypot(last.x - town.goal!.x, last.y - town.goal!.y)).toBeLessThan(RANGE + 2);
		for (const p of town.carriers) {
			const { gave, got, hops } = p.copy!;
			expect(hops).toBeLessThanOrEqual(MAX_HOPS);
			// They keep walking while it is in the air.
			expect(Math.hypot(gave.x - got.x, gave.y - got.y)).toBeLessThan(RANGE + 90);
		}
		run(() => !!town.truck && town.truck.there >= 0);
		// Whoever is hurt stays where they fell, and the truck stops right beside them.
		expect({ x: town.sender!.x, y: town.sender!.y }).toEqual(fell);
		expect(Math.hypot(town.truck!.x - fell.x, town.truck!.y - fell.y)).toBeLessThan(70);
	}
	// From getting hurt to being delivered. Nobody should have to wait for it.
	expect(Math.max(...times)).toBeLessThan(24);
	expect(Math.min(...times)).toBeGreaterThan(5);
});

test('somebody who is put down ends up back on a street', () => {
	const town = new Town(7, 3, dice(1));
	const p = town.people[0];
	for (const [x, y] of [
		[5, 5],
		[town.w - 5, town.h - 5],
		[town.w / 2, 170]
	]) {
		Object.assign(p, { x, y, held: true });
		town.drop(p);
		expect(p.b[0]).toBeGreaterThanOrEqual(0);
		expect(p.b[0]).toBeLessThan(7);
		expect(p.b[1]).toBeGreaterThanOrEqual(0);
		expect(p.b[1]).toBeLessThan(3);
	}
});
