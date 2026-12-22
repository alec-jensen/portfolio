/**
 * When scrolling comes to a stop close to a big card, the page glides the last bit so that the card sits squarely in
 * the view. It only ever finishes a movement: it never pulls back against the way you were going, and a card that is
 * taller than the screen can be read at any position. A demo that asks for it with `data-center` ends up in the middle
 * of the screen, whatever card it is in. A section marked
 * `data-no-snap` is left alone.
 */
const REACH = 0.24;
const EDGE = 12;

export function snap() {
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	let last = scrollY;
	let from = scrollY;
	let timer = 0;
	let gliding = false;
	let touching = false;
	let byHand = 0;

	/** How far to go, or 0 when there is nothing worth lining up with. */
	function away(direction: number) {
		const high = innerHeight;
		let best = 0;
		for (const demo of document.querySelectorAll<HTMLElement>('main [data-center]')) {
			const { top, height } = demo.getBoundingClientRect();
			// Too tall for the screen: from its top, where the picture is.
			const d = height <= high ? top - (high - height) / 2 : top;
			if (Math.abs(d) <= high * (d * direction >= 0 ? 0.42 : 0.2)) return d || 0.01;
		}
		for (const card of document.querySelectorAll<HTMLElement>(
			'main section:not(.hero, section section, [data-no-snap])'
		)) {
			const { top, bottom, height } = card.getBoundingClientRect();
			if (height < high * 0.55 || bottom < 0 || top > high) continue;
			const spots =
				height <= high - EDGE ? [top - (high - height) / 2] : [top - EDGE, bottom - high + EDGE];
			for (const d of spots) {
				const limit = d * direction >= 0 ? high * REACH : 50;
				if (Math.abs(d) <= limit && (!best || Math.abs(d) < Math.abs(best))) best = d || 0.01;
			}
		}
		return best;
	}

	function stop() {
		if (gliding) {
			gliding = false;
			from = scrollY;
			return;
		}
		// Only after somebody scrolled: not after a link, and not while a finger is still down.
		if (touching || still.matches || performance.now() - byHand > 2500) return;
		if (document.querySelector('dialog[open], .held')) return;
		const d = away(Math.sign(scrollY - from));
		from = scrollY;
		const end = document.documentElement.scrollHeight - innerHeight;
		const to = Math.max(0, Math.min(end, scrollY + d));
		if (Math.abs(to - scrollY) < 4) return;
		gliding = true;
		scrollTo({ top: to, behavior: 'smooth' });
	}

	const onscroll = () => {
		if (scrollY === last) return;
		last = scrollY;
		clearTimeout(timer);
		timer = window.setTimeout(stop, 130);
	};
	/** Anything the visitor does takes over at once. */
	const hand = () => {
		byHand = performance.now();
		if (gliding) {
			gliding = false;
			scrollTo({ top: scrollY, behavior: 'instant' });
			from = scrollY;
		}
	};
	const keys = (e: KeyboardEvent) => {
		if (/^(Arrow(Up|Down)|Page(Up|Down)| |Home|End)$/.test(e.key)) hand();
	};
	const down = () => {
		touching = true;
		hand();
	};
	const up = (e: TouchEvent) => {
		touching = e.touches.length > 0;
		byHand = performance.now();
		clearTimeout(timer);
		timer = window.setTimeout(stop, 160);
	};
	const passive = { passive: true };
	addEventListener('scroll', onscroll, passive);
	addEventListener('wheel', hand, passive);
	addEventListener('keydown', keys);
	addEventListener('touchstart', down, passive);
	addEventListener('touchend', up, passive);
	addEventListener('touchcancel', up, passive);
	return () => {
		clearTimeout(timer);
		removeEventListener('scroll', onscroll);
		removeEventListener('wheel', hand);
		removeEventListener('keydown', keys);
		removeEventListener('touchstart', down);
		removeEventListener('touchend', up);
		removeEventListener('touchcancel', up);
	};
}
