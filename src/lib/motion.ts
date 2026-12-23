/** Movement for things that come, go or change. Everything is instant for people who asked for less motion. */
import { cubicIn, cubicOut } from 'svelte/easing';
import type { Attachment } from 'svelte/attachments';
import type { TransitionConfig } from 'svelte/transition';

export const still = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The same spring as --spring in styles.css. */
export const SPRING =
	'linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)';

const back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

interface Options {
	y?: number;
	x?: number;
	scale?: number;
	turn?: number;
	delay?: number;
	duration?: number;
}

/** Comes in with a little overshoot. */
export function arrive(_: Element, o: Options = {}): TransitionConfig {
	if (still()) return { duration: 0 };
	const { x = 0, y = 14, scale = 0.92, turn = 0 } = o;
	return {
		delay: o.delay ?? 0,
		duration: o.duration ?? 420,
		easing: back,
		css: (t, u) =>
			`opacity: ${Math.min(1, t * 1.6)}; translate: ${x * u}px ${y * u}px; scale: ${1 - (1 - scale) * u}; rotate: ${turn * u}deg`
	};
}

/** Goes away quicker than it came. */
export function leave(_: Element, o: Options = {}): TransitionConfig {
	if (still()) return { duration: 0 };
	const { x = 0, y = -10, scale = 0.94, turn = 0 } = o;
	return {
		delay: o.delay ?? 0,
		duration: o.duration ?? 180,
		easing: cubicIn,
		css: (t, u) =>
			`opacity: ${t}; translate: ${x * u}px ${y * u}px; scale: ${1 - (1 - scale) * u}; rotate: ${turn * u}deg`
	};
}

/** Opens and closes the room it takes, so that nothing around it jumps. */
export function unfold(
	node: Element,
	o: { delay?: number; duration?: number } = {}
): TransitionConfig {
	if (still()) return { duration: 0 };
	const style = getComputedStyle(node);
	const of = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
	const parts = ['height', 'padding-top', 'padding-bottom', 'margin-top', 'margin-bottom'].map(
		(name) => [name, of(name)] as const
	);
	// Its share of the gap in a grid or flex list closes too.
	const gap = node.parentElement ? parseFloat(getComputedStyle(node.parentElement).rowGap) || 0 : 0;
	return {
		delay: o.delay ?? 0,
		duration: o.duration ?? 320,
		easing: cubicOut,
		css: (t, u) =>
			`overflow: hidden; min-height: 0; opacity: ${t}; ${parts.map(([n, v]) => `${n}: ${v * t - (n === 'margin-bottom' ? gap * u : 0)}px`).join('; ')}`
	};
}

/** A picture that is still on its way fades in once it's here. */
export const develop: Attachment<HTMLImageElement> = (node) => {
	if (node.complete || still()) return;
	node.style.opacity = '0';
	const show = () => {
		node.style.opacity = '';
		node.animate([{ opacity: 0 }, {}], { duration: 500, easing: 'ease-out' });
	};
	node.addEventListener('load', show, { once: true });
	node.addEventListener('error', show, { once: true });
};

/** A video that plays while it can be seen. Without motion it waits for a press of the button. */
export const onView: Attachment<HTMLVideoElement> = (node) => {
	if (still()) return;
	const watch = new IntersectionObserver(
		([e]) => (e.isIntersecting ? node.play().catch(() => {}) : node.pause()),
		{ threshold: 0.4 }
	);
	watch.observe(node);
	return () => watch.disconnect();
};

/** For lists: moves what stays to its new place. */
export const shuffle = (distance: number) => (still() ? 0 : Math.min(500, 220 + distance * 0.6));

/** Whenever what's inside gets taller or shorter, the box follows smoothly. It needs a single child. */
export const follow: Attachment<HTMLElement> = (node) => {
	const inside = node.firstElementChild as HTMLElement | null;
	if (!inside) return;
	let height = inside.offsetHeight;
	let running: Animation | undefined;
	const size = new ResizeObserver(() => {
		const next = inside.offsetHeight;
		if (next === height) return;
		const from = running ? node.offsetHeight : height;
		height = next;
		if (still() || !from) return;
		running?.cancel();
		node.style.overflow = 'clip';
		const now = node.animate([{ height: `${from}px` }, { height: `${next}px` }], {
			duration: 420,
			easing: 'cubic-bezier(.2,.9,.25,1)'
		});
		running = now;
		now.onfinish = () => {
			if (running !== now) return;
			running = undefined;
			node.style.overflow = '';
		};
	});
	size.observe(inside);
	return () => size.disconnect();
};
