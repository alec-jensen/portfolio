import type { Attachment } from 'svelte/attachments';

const GLYPHS = '#%&$@*+=<>/?01234567ABCDEFGHKLMNPRSTUVXYZ';

/** Scrambles the text inside and works it out again, letter by letter. */
export function decode(node: Element, ms = 700) {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || node.hasAttribute('data-busy'))
		return;
	node.setAttribute('data-busy', '');
	const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
	const texts: { at: Text; plain: string }[] = [];
	while (walker.nextNode()) {
		const at = walker.currentNode as Text;
		if (at.data.trim()) texts.push({ at, plain: at.data });
	}
	const from = performance.now();
	const step = (now: number) => {
		const done = Math.min(1, (now - from) / ms);
		for (const t of texts) {
			const known = Math.floor(t.plain.length * done);
			t.at.data =
				t.plain.slice(0, known) +
				[...t.plain.slice(known)]
					.map((c) => (/\s/.test(c) ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
					.join('');
		}
		if (done < 1) requestAnimationFrame(step);
		else node.removeAttribute('data-busy');
	};
	requestAnimationFrame(step);
}

/** Deciphers itself when it first comes into view, and again whenever you point at it. */
export const cipher: Attachment = (node) => {
	const again = () => decode(node, 450);
	const sight = new IntersectionObserver(
		([e]) => {
			if (!e.isIntersecting) return;
			sight.disconnect();
			decode(node, 1100);
		},
		{ threshold: 0.6 }
	);
	sight.observe(node);
	node.addEventListener('pointerenter', again);
	return () => {
		sight.disconnect();
		node.removeEventListener('pointerenter', again);
	};
};
