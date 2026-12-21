/** Things to find. What somebody has found stays in their own browser. */
export const EGGS = {
	sos: 'Morse code',
	duck: 'Rubber duck',
	gravity: 'Gravity',
	roll: 'Barrel roll',
	debug: 'Debug view',
	party: 'Party',
	sudo: 'Not a sudoer',
	ping: 'Ping',
	coffee: 'Teapot',
	vim: 'Got out of vim',
	morph: 'Shapeshifter',
	lost: 'Lost duck',
	poke: 'Poked the boat',
	nap: 'Boat nap',
	broken: 'Broke the boat',
	nessie: 'Something in the water'
};
export type Egg = keyof typeof EGGS;
export const TOTAL = Object.keys(EGGS).length;
const KEY = 'eggs';

export const eggs = $state({
	found: [] as Egg[],
	notes: [] as { id: number; text: string }[],
	ducks: [] as { id: number; size: number }[],
	vim: false,
	badge: false
});

export function recall() {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		if (Array.isArray(saved)) eggs.found = saved.filter((e): e is Egg => e in EGGS);
	} catch {
		// Storage can be switched off. Then they start over every visit.
	}
}

let next = 0;
export function say(text: string, ms = 4200) {
	const id = next++;
	eggs.notes.push({ id, text });
	setTimeout(() => (eggs.notes = eggs.notes.filter((n) => n.id !== id)), ms);
}

export function find(egg: Egg) {
	if (eggs.found.includes(egg)) return;
	eggs.found.push(egg);
	try {
		localStorage.setItem(KEY, JSON.stringify(eggs.found));
	} catch {
		// As above.
	}
	say(`${EGGS[egg]}. ${eggs.found.length} of ${TOTAL} found.`);
	if (eggs.found.length === TOTAL) setTimeout(() => (eggs.badge = true), 1800);
}
