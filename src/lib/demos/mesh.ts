/**
 * Beacon's relay rules on a small map: a phone stores a message once, passes it to every peer in range until the
 * hop limit, and uploads instead of relaying when it has signal. Phones keep what they carry, so one that
 * walks into range later still passes it on.
 */
export interface Phone {
	x: number;
	y: number;
	on: boolean;
}

export interface Copy {
	hops: number;
	from: number | null;
}

export const MAX_HOPS = 10;

export const inRange = (a: Phone, b: Phone, range: number) =>
	Math.hypot(a.x - b.x, a.y - b.y) <= range;

/** One round of radio. Returns the copies received this round, by phone. */
export function relay(
	phones: Phone[],
	held: Map<number, Copy>,
	online: (p: Phone) => boolean,
	range: number
) {
	const received = new Map<number, Copy>();
	for (const [from, copy] of held) {
		const sender = phones[from];
		if (!sender.on || online(sender) || copy.hops >= MAX_HOPS) continue;
		phones.forEach((peer, to) => {
			if (to === from || !peer.on || held.has(to) || received.has(to)) return;
			if (inRange(sender, peer, range)) received.set(to, { hops: copy.hops + 1, from });
		});
	}
	return received;
}

/** The phone that would upload first, if any copy has reached signal. */
export function gateway(phones: Phone[], held: Map<number, Copy>, online: (p: Phone) => boolean) {
	let best: number | null = null;
	for (const [i, copy] of held) {
		if (!phones[i].on || !online(phones[i])) continue;
		if (best === null || copy.hops < held.get(best)!.hops) best = i;
	}
	return best;
}

/** The phones a copy travelled through, from the sender. */
export function trail(held: Map<number, Copy>, end: number) {
	const path = [end];
	for (let at = held.get(end); at && at.from !== null; at = held.get(at.from))
		path.unshift(at.from);
	return path;
}
