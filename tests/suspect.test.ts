import { expect, test } from '@playwright/test';
import { score, type Newcomer } from '../src/lib/demos/suspect';

// The expected numbers come from running heuristics_engine.py itself.
test('newcomers get the same score as in the bot', () => {
	const calm: Newcomer = {
		username: 'quiet_otter',
		displayName: true,
		avatar: 'still',
		age: 1000 * 86400,
		joins: 1,
		sameAvatar: 0,
		booster: false,
		flagged: false,
		link: false,
		everyone: false
	};
	const of = (change: Partial<Newcomer>) => score({ ...calm, ...change }, ['harborlight']).score;
	expect(of({})).toBe(0);
	expect(of({ username: 'hаrborlight', age: 20 * 86400 })).toBe(75);
	expect(
		of({ username: 'user4821', displayName: false, age: 5 * 3600, joins: 12, sameAvatar: 6 })
	).toBe(93);
	expect(of({ username: 'free-nitro', avatar: 'none', age: 600, link: true, everyone: true })).toBe(
		100
	);
	expect(of({ username: 'harborlight' })).toBe(0);
});
