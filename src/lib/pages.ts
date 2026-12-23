import type { OnNavigate } from '@sveltejs/kit';
import { preloadCode } from '$app/navigation';
import { still } from './motion';

/**
 * From one page to the next without a cut. A card that is clicked opens into the page behind it: its colour becomes the
 * first panel, its shape goes to the top, and every letter of its name flies to its place in the heading by itself.
 * Going back is the same film played backwards. Between two pages that have nothing in common the letters are reused, so
 * the o in Projects ends up in About, and whatever is left over drops out or pops in.
 *
 * The browser takes a picture of everything that has a name before and after, and moves one picture to the other. This
 * only decides what gets which name, and then adjusts the timing of each piece.
 */
const MOST_LETTERS = 28;
const MOST_PANELS = 4;
/** The menu, from left to right. Pages next to each other in it move sideways. */
const ORDER = ['/', '/projects', '/blog', '/about', '/contact'];

type Way = 'in' | 'out' | 'left' | 'right';

const onScreen = (el: Element | null | undefined): el is HTMLElement => {
	if (!(el instanceof HTMLElement)) return false;
	const { top, bottom, width } = el.getBoundingClientRect();
	return width > 0 && bottom > 0 && top < innerHeight;
};
/** Things further down wait to be scrolled to before they show. See reveal.ts. */
const visible = (el: Element | null | undefined): el is HTMLElement =>
	onScreen(el) && !el.closest('[data-waiting]');

/** What leads to a page: a card that is a link, or a panel with a link to it inside. */
function door(path: string) {
	const links = [...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].filter(
		(a) => a.pathname === path && a.host === location.host
	);
	const card = links.find((a) => a.querySelector('h2'));
	if (card) return visible(card) ? { panel: card.querySelector('section')!, button: null } : null;
	// On the home page it is the panel with the button.
	const button = links.find((a) => a.matches('.pill:not(.blob)') && visible(a.closest('section')));
	return button ? { panel: button.closest('section')!, button } : null;
}

/** Everything on the page as it is now that has a part in the change. */
function cast(other: string) {
	const from = door(other);
	const heading = from ? from.panel.querySelector('h2') : document.querySelector('main h1');
	// The name of a tall panel is often off the screen by the time its button is there. The button has the same name
	// in it, so the letters come out of that.
	const said = heading?.textContent?.trim() ?? '';
	const spoken =
		!visible(heading) &&
		visible(from?.button) &&
		from.button.textContent?.toLowerCase().includes(said.toLowerCase());
	const title = spoken ? from!.button : heading;
	const shape = from
		? from.panel.querySelector('.blob')
		: document.querySelector('main .head .blob .blob, main .mark .blob');
	const around = [
		...document.querySelectorAll<HTMLElement>('main section:not(section section, .hero)')
	].filter(onScreen);
	const panels = around.filter(visible);
	// A panel that only just peeks in may not show yet, but it is still where the card has to go.
	const card = from?.panel ?? around[0] ?? null;
	return {
		title: visible(title) ? title : null,
		only: spoken ? said : '',
		shape: visible(shape) ? shape : null,
		card,
		panels: panels.filter((p) => p !== card).slice(0, MOST_PANELS)
	};
}

/** Gives things their names, and knows how to take them back. */
function dress(other: string) {
	const { title, only, shape, card, panels } = cast(other);
	const undo: (() => void)[] = [];
	const letters: string[] = [];
	const names = new Set<string>();
	const colors = new Map<string, string>();
	const name = (el: HTMLElement, id: string, kind: string) => {
		el.style.setProperty('view-transition-name', id);
		el.style.setProperty('view-transition-class', kind);
		names.add(id);
		undo.push(() => {
			el.style.removeProperty('view-transition-name');
			el.style.removeProperty('view-transition-class');
		});
	};

	if (card) name(card, 'card', 'card');
	if (shape) name(shape, 'shape', 'shape');
	panels.forEach((p, i) => name(p, `panel-${i}`, 'panel'));

	if (title) {
		// The hero has a box for every letter already.
		const own = [...title.querySelectorAll<HTMLElement>('i')];
		const boxes = own.length ? own : overlay(title, undo, only);
		if (!boxes) name(title, 'title', 'title');
		// The same letter on both pages gets the same name: the first e goes to the first e. An E is another letter.
		const count = new Map<number, number>();
		for (const box of boxes ?? []) {
			const code = (box.textContent ?? '').trim().codePointAt(0);
			if (!code) continue;
			const nth = count.get(code) ?? 0;
			count.set(code, nth + 1);
			const id = `letter-${code}-${nth}`;
			letters.push(id);
			colors.set(id, getComputedStyle(box).webkitTextFillColor);
			name(box, id, 'letter');
		}
	}
	const here = !!document.querySelector('header [aria-current=page]');
	const top = visible(document.querySelector('header'));
	return { letters, names, colors, here, top, undress: () => undo.splice(0).forEach((f) => f()) };
}

/**
 * Puts a box over each letter of a heading, exactly where it is drawn. The text underneath only turns transparent, so
 * nothing can move when the boxes go away again. With `only`, it does this for that one word or name.
 */
function overlay(title: HTMLElement, undo: (() => void)[], only = '') {
	const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
	const found: { letter: string; box: DOMRect }[] = [];
	const range = document.createRange();
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		const from = only ? node.data.toLowerCase().lastIndexOf(only.toLowerCase()) : 0;
		if (from < 0) continue;
		for (let i = from; i < (only ? from + only.length : node.length); i++) {
			if (!node.data[i].trim()) continue;
			range.setStart(node, i);
			range.setEnd(node, i + 1);
			found.push({ letter: node.data[i], box: range.getBoundingClientRect() });
		}
	}
	if (!found.length || found.length > MOST_LETTERS) return null;

	const style = getComputedStyle(title);
	const size = parseFloat(style.fontSize);
	const home = title.getBoundingClientRect();
	const sheet = document.createElement('span');
	sheet.ariaHidden = 'true';
	sheet.style.cssText = 'position:absolute;inset:0;pointer-events:none;white-space:pre';
	const boxes = found.map(({ letter, box }) => {
		const el = document.createElement('span');
		el.textContent = letter;
		el.style.cssText = `position:absolute;line-height:1;left:${box.left - home.left}px;top:${
			box.top + box.height / 2 - size / 2 - home.top
		}px;-webkit-text-fill-color:${style.color}`;
		sheet.append(el);
		return el;
	});
	const before = title.getAttribute('style');
	if (style.position === 'static') title.style.position = 'relative';
	if (only) {
		// Only the name leaves. The words around it stay on the button.
		const hole = new Range();
		const node = [...title.childNodes].find(
			(n): n is Text => n instanceof Text && n.data.toLowerCase().includes(only.toLowerCase())
		);
		const start = node?.data.toLowerCase().lastIndexOf(only.toLowerCase()) ?? -1;
		if (node && start >= 0 && 'highlights' in CSS) {
			hole.setStart(node, start);
			hole.setEnd(node, start + only.length);
			CSS.highlights.set('gone', new Highlight(hole));
			undo.push(() => CSS.highlights.delete('gone'));
		}
	} else title.style.setProperty('-webkit-text-fill-color', 'transparent');
	title.append(sheet);
	// Lines are rounded to whole pixels, each in its own way. Whatever is left between a letter and its copy goes here.
	const slips = boxes.map((el, i) => {
		range.selectNodeContents(el);
		const at = range.getBoundingClientRect();
		return [found[i].box.left - at.left, found[i].box.top - at.top];
	});
	boxes.forEach((el, i) => {
		el.style.left = `${parseFloat(el.style.left) + slips[i][0]}px`;
		el.style.top = `${parseFloat(el.style.top) + slips[i][1]}px`;
	});
	undo.push(() => {
		sheet.remove();
		if (before === null) title.removeAttribute('style');
		else title.setAttribute('style', before);
	});
	return boxes;
}

const depth = (path: string) => path.split('/').filter(Boolean).length;

function direction(from: string, to: string): Way {
	const a = ORDER.indexOf(from);
	const b = ORDER.indexOf(to);
	if (a > 0 && b > 0) return b > a ? 'right' : 'left';
	return depth(to) > depth(from) ? 'in' : 'out';
}

/**
 * What is playing. All of it hangs on the document itself and holds its last frame, so it would still be there for the
 * next change of page if nobody cleared it away.
 */
const playing = new Set<Animation>();
function clear() {
	for (const animation of playing) animation.cancel();
	playing.clear();
}

/** How long all of it takes, in milliseconds. */
const LENGTH = 640;
/** Slow at both ends, so that it is just as good backwards. */
const EASE = [0.6, 0, 0.2, 1] as const;

/**
 * The one timeline that every change of page follows. It is written down for going in: from the outside, which is the
 * page with the card, to the inside, which is the page behind it. Coming back plays the same thing from its end to its
 * beginning, down to the easing.
 */
function conduct(old: ReturnType<typeof dress>, now: ReturnType<typeof dress>, way: Way) {
	const root = document.documentElement;
	const back = way === 'out' || way === 'left';
	const [outside, inside] = back ? [now, old] : [old, now];

	clear();
	// Where everything was, before the browser's own animations are thrown out.
	const start = new Map<string, Keyframe>();
	for (const animation of document.getAnimations()) {
		const effect = animation.effect;
		if (!(effect instanceof KeyframeEffect)) continue;
		const pseudo = effect.pseudoElement ?? '';
		if (!pseudo.startsWith('::view-transition')) continue;
		const id = /^::view-transition-group\((.+)\)$/.exec(pseudo)?.[1];
		if (id) start.set(id, effect.getKeyframes()[0]);
		animation.cancel();
	}

	const play = (pseudo: string, frames: Keyframe[], delay: number, duration: number) => {
		const [a, b, c, d] = EASE;
		playing.add(
			root.animate(back ? frames.toReversed() : frames, {
				pseudoElement: `::view-transition-${pseudo}`,
				fill: 'both',
				duration,
				delay: back ? LENGTH - delay - duration : delay,
				easing: `cubic-bezier(${(back ? [1 - c, 1 - d, 1 - a, 1 - b] : [a, b, c, d]).join()})`
			})
		);
	};
	const out = (id: string, frames: Keyframe[], delay: number, duration: number) =>
		play(`${back ? 'new' : 'old'}(${id})`, frames, delay, duration);
	const into = (id: string, frames: Keyframe[], delay: number, duration: number) =>
		play(`${back ? 'old' : 'new'}(${id})`, frames, delay, duration);

	/**
	 * Moves something from where it was to where it is. Only as a transform, which stays smooth on a busy page. The
	 * browser takes no picture of what is off the screen, and then there is nothing to move and this says so.
	 */
	const move = (id: string, delay: number, duration: number, stretch = true) => {
		const from = start.get(id);
		const pseudo = `::view-transition-group(${id})`;
		const to = getComputedStyle(root, pseudo);
		const [w, h] = [parseFloat(to.width), parseFloat(to.height)];
		const [fw, high] = [parseFloat(String(from?.width)), parseFloat(String(from?.height))];
		if (!from || ![w, h, fw, high].every((n) => n > 0)) return false;
		// A letter never changes its proportions, however much room its line has above and below. It sits in the middle.
		const fh = id.startsWith('letter') ? (h * fw) / w : high;
		const end = { transform: to.transform, width: `${w}px`, height: `${h}px` };
		let begin: Keyframe = {
			transform: from.transform,
			width: from.width,
			height: from.height
		};
		if (stretch) {
			// The same place as before, but for a box that already has its new size.
			const [ox, oy] = to.transformOrigin.split(' ').map(parseFloat);
			const [rx, ry] = [ox / w, oy / h];
			const m = new DOMMatrix()
				.translate(-ox + rx * fw, -oy + ry * high)
				.multiply(new DOMMatrix(String(from.transform)))
				.translate(-rx * fw, -ry * high)
				.translate(0, (high - fh) / 2)
				.scale(fw / w, fh / h)
				.translate(ox, oy);
			begin = { transform: m.toString() };
		}
		const frames = [begin, stretch ? { transform: end.transform } : end];
		// play() turns things around on the way back, and this already goes from old to new.
		play(`group(${id})`, back ? frames.toReversed() : frames, delay, duration);
		return true;
	};
	const appear = [{ opacity: 0 }, { opacity: 1 }];
	const vanish = [{ opacity: 1 }, { opacity: 0 }];

	// The page around it all.
	const side = way === 'left' || way === 'right';
	const off = (n: number) => (side ? `${n}px 0` : `0 ${n}px`);
	out(
		'root',
		[
			{ opacity: 1, translate: '0 0' },
			{ opacity: 0, translate: off(-24) }
		],
		0,
		220
	);
	into(
		'root',
		[
			{ opacity: 0, translate: off(28) },
			{ opacity: 1, translate: '0 0' }
		],
		260,
		380
	);

	// What both have. The picture of the inside fades in over the other one, so nothing ever goes dark in between.
	for (const [id, wait, span] of [
		['card', 0, 600],
		['shape', 30, 570],
		['title', 0, 560]
	] as const) {
		if (move(id, wait, span, id !== 'card')) {
			into(id, appear, 90, 260);
			// It is covered by now, unless the two have different outlines.
			out(id, vanish, 340, 120);
		} else {
			if (outside.names.has(id)) out(id, vanish, 0, 200);
			if (inside.names.has(id)) into(id, appear, 260, 340);
		}
	}

	// The letters set off almost together, first to last, and land the same way.
	const shared = inside.letters.filter((id) => outside.names.has(id) && start.has(id));
	const step = Math.min(9, 80 / Math.max(1, shared.length - 1));
	shared.forEach((id, i) => {
		move(id, i * step, 540);
		// Only one picture of a letter is ever seen: the big, sharp one from the inside. They change places while they
		// are still the same size, because next to each other at any other size they would not quite line up.
		const swap = outside.colors.get(id) === inside.colors.get(id) ? 1 : 80;
		into(id, appear, i * step, swap);
		out(id, vanish, i * step, swap);
	});
	outside.letters
		.filter((id) => !shared.includes(id))
		.forEach((id, i) =>
			out(
				id,
				[
					{ opacity: 1, translate: '0 0' },
					{ opacity: 0, translate: '0 36px' }
				],
				i * 8,
				220
			)
		);
	inside.letters
		.filter((id) => !shared.includes(id))
		.forEach((id, i) =>
			into(
				id,
				[
					{ opacity: 0, translate: '0 44px' },
					{ opacity: 1, translate: '0 0' }
				],
				200 + i * 12,
				320 - i * 4
			)
		);

	for (let i = 0; i < MOST_PANELS; i++) {
		const id = `panel-${i}`;
		out(
			id,
			[
				{ opacity: 1, translate: '0 0' },
				{ opacity: 0, translate: off(-40) }
			],
			i * 15,
			220
		);
		into(
			id,
			[
				{ opacity: 0, translate: off(70) },
				{ opacity: 1, translate: '0 0' }
			],
			220 + i * 40,
			420 - i * 40
		);
	}

	// The menu, and the mark on the page you are on.
	if (move('top', 0, 420, false)) {
		into('top', appear, 60, 240);
		out('top', vanish, 300, 100);
	} else {
		if (outside.top) out('top', vanish, 0, 160);
		if (inside.top) into('top', appear, 260, 240);
	}
	if (old.here && now.here && move('here', 0, 480)) return;
	if (inside.here) into('here', appear, 380, 220);
	if (outside.here) out('here', vanish, 0, 200);
}

let latest: ViewTransition | undefined;
let moving: Promise<unknown> = Promise.resolve();
/** For anything heavy, like starting a 3D scene: once the pages have stopped moving. */
export const settled = () => moving;

export function travel(navigation: OnNavigate): Promise<void> | void {
	const { from, to } = navigation;
	if (!from || !to || from.url.pathname === to.url.pathname) return;
	if (!document.startViewTransition || still()) return;

	const [a, b] = [from.url.pathname, to.url.pathname];
	const way = direction(a, b);
	const root = document.documentElement;
	return new Promise((resolve) => {
		const old = dress(b);
		let now: ReturnType<typeof dress> | undefined;
		clear();
		root.dataset.way = way;
		const change = document.startViewTransition(async () => {
			resolve();
			// Somebody can change their mind on the way.
			await navigation.complete.catch(() => {});
			old.undress();
			now = dress(a);
		});
		latest = change;
		moving = change.finished.catch(() => {});
		change.ready.then(() => now && conduct(old, now, way)).catch(() => {});
		change.finished
			.catch(() => {})
			.finally(() => {
				old.undress();
				now?.undress();
				// Unless another one has started since.
				if (latest !== change) return;
				clear();
				delete root.dataset.way;
			});
	});
}

const REST = [
	...ORDER.filter((path) => path !== '/blog'),
	...['firescript', 'roboboat', 'rosman', 'sofar', 'hackathons', 'kidney-bot', 'homelab'].map(
		(name) => `/projects/${name}`
	),
	'/setup',
	'/legal'
];

/**
 * Gets the text and code of the other pages once this one has nothing left to do, so that a click never waits for the
 * network. It is small. Pictures, videos and the 3D scenes still wait until somebody is about to see them.
 */
export function stockUp() {
	const { connection } = navigator as Navigator & {
		connection?: { saveData?: boolean; effectiveType?: string };
	};
	if (connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return () => {};
	const left = REST.filter((path) => path !== location.pathname);
	const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
	let gone = false;
	const next = () => {
		const path = left.shift();
		if (gone || !path) return;
		settled()
			.then(() => preloadCode(path))
			.catch(() => {})
			.finally(() => idle(next));
	};
	const timer = setTimeout(() => idle(next), 1200);
	return () => {
		gone = true;
		clearTimeout(timer);
	};
}
