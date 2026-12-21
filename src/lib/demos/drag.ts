/** Turns a pointer position into the coordinates of the SVG it happened in. */
export function svgPoint(svg: SVGSVGElement, e: PointerEvent) {
	const m = svg.getScreenCTM();
	if (!m) return { x: 0, y: 0 };
	const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
	return { x: p.x, y: p.y };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const arrows: Record<string, [number, number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1]
};

/** Arrow keys move a focused item by `step`. Returns the change, or null for any other key. */
export function arrowMove(e: KeyboardEvent, step: number) {
	const dir = arrows[e.key];
	if (!dir) return null;
	e.preventDefault();
	return { dx: dir[0] * step, dy: dir[1] * step };
}
