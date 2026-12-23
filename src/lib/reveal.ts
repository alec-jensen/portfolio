/** Springs things into place the first time they scroll into view. */
const SPRING =
	'linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)';
const EASE = 'cubic-bezier(0.2, 0.9, 0.25, 1)';

type Move = [frames: Keyframe[], ms: number, easing: string];

// Only the individual scale, translate and rotate properties, so nothing here fights with dragging.
const moves: Record<string, Move> = {
	'main section:not(.hero)': [
		[
			{ opacity: 0, translate: '0 90px', scale: '0.94' },
			// Easy to read well before it has stopped moving.
			{ opacity: 1, offset: 0.3 },
			{ opacity: 1, translate: '0 0', scale: '1' }
		],
		600,
		EASE
	],
	'main .blob': [[{ scale: '0', rotate: '-50deg' }, {}], 900, SPRING],
	'main .me': [[{ scale: '0', rotate: '50deg' }, {}], 900, SPRING],
	'main .big': [
		[
			{ scale: '0.4', opacity: 0 },
			{ scale: '1', opacity: 1 }
		],
		800,
		SPRING
	],
	'main .steps > li': [
		[
			{ opacity: 0, translate: '-46px 0', scale: '0.7' },
			{ opacity: 1, translate: '0 0', scale: '1' }
		],
		800,
		SPRING
	],
	'main .hacks > li, main .rows > li, main dl > div': [
		[
			{ opacity: 0, translate: '0 34px' },
			{ opacity: 1, translate: '0 0' }
		],
		500,
		EASE
	],
	'footer .mail': [
		[
			{ opacity: 0, translate: '0 60px' },
			{ opacity: 1, translate: '0 0' }
		],
		750,
		SPRING
	]
};

/** What has been seen on this page. Following a link within it must not hide any of that again. */
const seen = new WeakSet<Element>();

/**
 * Hides what is below the screen until it is reached. What can already be seen is left alone, so a page never
 * flashes, and without JavaScript everything is simply there. Hidden means transparent, not invisible, so the
 * keyboard and screen readers still reach it.
 */
export function reveal(): () => void {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
	const waiting = new Map<HTMLElement, Move>();
	const show = (el: HTMLElement, delay = 0, animate = true) => {
		const move = waiting.get(el);
		if (!move) return;
		waiting.delete(el);
		seen.add(el);
		watcher.unobserve(el);
		el.style.removeProperty('opacity');
		delete el.dataset.waiting;
		if (animate)
			el.animate(move[0], { duration: move[1], easing: move[2], delay, fill: 'backwards' });
	};
	const watcher = new IntersectionObserver(
		(entries) => {
			// Neighbours arriving together go one after another.
			const queue = new Map<Element | null, number>();
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				const el = e.target as HTMLElement;
				const nth = queue.get(el.parentElement) ?? 0;
				queue.set(el.parentElement, nth + 1);
				show(el, (el.matches('.blob') ? 100 : 0) + nth * 60);
			}
		},
		{ rootMargin: '0px 0px -5% 0px' }
	);
	for (const [selector, move] of Object.entries(moves)) {
		for (const el of document.querySelectorAll<HTMLElement>(selector)) {
			if (seen.has(el)) continue;
			if (el.getBoundingClientRect().top < innerHeight * 0.95) {
				seen.add(el);
				continue;
			}
			waiting.set(el, move);
			el.style.opacity = '0';
			el.dataset.waiting = '';
			watcher.observe(el);
		}
	}
	// The observer never hears of something that was jumped straight past, or that sits too near the end of
	// the page to get far enough up the screen.
	const scrolled = () => {
		const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
		for (const el of [...waiting.keys()]) {
			const box = el.getBoundingClientRect();
			if (box.bottom <= 0) show(el, 0, false);
			else if (end && box.top < innerHeight) show(el);
		}
	};
	// Tabbing to something hidden brings it in at once, and so does printing.
	const focus = (e: FocusEvent) => {
		for (const el of [...waiting.keys()]) if (el.contains(e.target as Node)) show(el);
	};
	const all = () => {
		for (const el of [...waiting.keys()]) show(el, 0, false);
	};
	addEventListener('scroll', scrolled, { passive: true });
	addEventListener('beforeprint', all);
	document.addEventListener('focusin', focus);
	return () => {
		watcher.disconnect();
		removeEventListener('scroll', scrolled);
		removeEventListener('beforeprint', all);
		document.removeEventListener('focusin', focus);
		for (const el of waiting.keys()) {
			el.style.removeProperty('opacity');
			delete el.dataset.waiting;
		}
	};
}
