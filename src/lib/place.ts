import { page } from '$app/state';
import { replaceState } from '$app/navigation';

/**
 * Keeps the address up to date with the part of the page that is being looked at, so that it can be copied from there at
 * any moment. It doesn't add anything to the history.
 */
export function place() {
	let timer = 0;
	let byHand = false;
	const settle = () => {
		if (!byHand || document.querySelector('dialog[open]')) return;
		const line = innerHeight * 0.45;
		let id = '';
		if (scrollY > innerHeight * 0.25) {
			// Side by side or one inside another, the one already in the address stays for as long as it is looked at.
			const now = document.getElementById(location.hash.slice(1))?.getBoundingClientRect();
			if (now && now.top <= line && now.bottom >= line) return;
			for (const part of document.querySelectorAll<HTMLElement>(
				'main section[id], main a[id], main [data-center]'
			)) {
				const { top, bottom } = part.getBoundingClientRect();
				if (top <= line && bottom >= line) {
					id = part.id || (part.closest('section')?.id ?? '');
					break;
				}
				// Between two of them: keep what was there.
				if (top > line) return;
			}
			// Past the last of them, at the foot of the page, it stays as well.
			if (!id) return;
		}
		const hash = id && `#${id}`;
		if (hash === location.hash) return;
		replaceState(location.pathname + location.search + hash, page.state);
	};
	const scroll = () => {
		clearTimeout(timer);
		timer = window.setTimeout(settle, 250);
	};
	const hand = () => (byHand = true);
	const passive = { passive: true };
	addEventListener('scroll', scroll, passive);
	addEventListener('wheel', hand, passive);
	addEventListener('touchmove', hand, passive);
	addEventListener('keydown', hand);
	addEventListener('pointerdown', hand, passive);
	return {
		/** A new page starts without a place, until somebody scrolls it. */
		rest() {
			clearTimeout(timer);
			byHand = false;
		},
		stop() {
			clearTimeout(timer);
			removeEventListener('scroll', scroll);
			removeEventListener('wheel', hand);
			removeEventListener('touchmove', hand);
			removeEventListener('keydown', hand);
			removeEventListener('pointerdown', hand);
		}
	};
}
