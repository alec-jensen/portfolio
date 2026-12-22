import { expect, test } from '@playwright/test';
import { COVER, MAX_HOPS, RANGE, Town, dice } from '../src/lib/demos/beacon';

test('every SOS reaches the tower, and is only passed between phones that are close', () => {
	const times: number[] = [];
	for (let seed = 0; seed < 40; seed++) {
		const town = seed % 2 ? new Town(7, 3, dice(seed)) : new Town(3, 4, dice(seed));
		for (let i = 0; i < 120; i++) town.step(1 / 60);
		town.send(town.farthest());
		let time = 0;
		while (town.done < 0 && time < 240) {
			town.step(1 / 60);
			time += 1 / 60;
		}
		times.push(time);
		expect(town.done, `seed ${seed}`).toBeGreaterThanOrEqual(0);
		expect(town.route[0]).toBe(town.sender);
		expect(
			Math.hypot(town.route.at(-1)!.x - town.tower.x, town.route.at(-1)!.y - town.tower.y)
		).toBeLessThanOrEqual(COVER);
		for (const p of town.carriers) {
			const { gave, got, hops } = p.copy!;
			expect(hops).toBeLessThanOrEqual(MAX_HOPS);
			// They keep walking while it is in the air.
			expect(Math.hypot(gave.x - got.x, gave.y - got.y)).toBeLessThan(RANGE + 40);
		}
	}
	times.sort((a, b) => a - b);
	// Most of the time nobody has to wait long to see it happen.
	expect(times[20]).toBeLessThan(20);
	console.log(times.map((t) => t.toFixed(0)).join(' '));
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
