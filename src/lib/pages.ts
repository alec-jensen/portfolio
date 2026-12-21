import type { OnNavigate } from '@sveltejs/kit';
import { still } from './motion';

/**
 * From one page to the next without a cut. The old page sinks away while the new one rises, and the title and the big
 * shape travel: from the card that was clicked to the top of the page it opens, and back again.
 */
const visible = (el: Element | null | undefined): el is HTMLElement => {
	if (!el) return false;
	const { top, bottom, width } = el.getBoundingClientRect();
	return width > 0 && bottom > 0 && top < innerHeight;
};

const card = (path: string) =>
	[...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].find(
		(a) => a.getAttribute('href') === path && a.querySelector('h2')
	);

/** The two things that travel, on the page as it is now. */
function travellers(path: string | null | undefined) {
	const from = path ? card(path) : undefined;
	const title = from ? from.querySelector('h2') : document.querySelector('main h1');
	const shape = from
		? from.querySelector('.blob')
		: document.querySelector('main .head .blob .blob, main .mark .blob');
	return [title, shape].map((el) => (visible(el) ? el : null));
}

const NAMES = ['title', 'shape'];

export function travel(navigation: OnNavigate): Promise<void> | void {
	const { from, to } = navigation;
	if (!from || !to || from.url.pathname === to.url.pathname) return;
	if (!document.startViewTransition || still()) return;

	const mark = (elements: (Element | null)[]) =>
		elements.forEach((el, i) => {
			if (el instanceof HTMLElement) el.style.viewTransitionName = NAMES[i];
		});
	return new Promise((resolve) => {
		mark(travellers(to.url.pathname));
		let after: (Element | null)[] = [];
		const change = document.startViewTransition(async () => {
			resolve();
			await navigation.complete;
			after = travellers(from.url.pathname);
			mark(after);
		});
		change.finished.finally(() => {
			for (const el of after) if (el instanceof HTMLElement) el.style.viewTransitionName = '';
		});
	});
}
