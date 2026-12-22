export interface Point {
	x: number;
	y: number;
}

/** Across and down, in pixels: top left, top right, bottom right, bottom left. */
export type Corners = [number, number][];

/** The outline of a box with rounded corners around (0, 0), the way CSS draws it. */
export function rounded(w: number, h: number, corners: Corners, steps = 7): Point[] {
	const [tl, tr, br, bl] = corners;
	// Corners that don't fit next to each other all shrink by the same amount.
	const k = Math.min(
		1,
		w / (tl[0] + tr[0] || 1),
		w / (bl[0] + br[0] || 1),
		h / (tl[1] + bl[1] || 1),
		h / (tr[1] + br[1] || 1)
	);
	const points: Point[] = [];
	const corner = (sx: number, sy: number, [rx, ry]: [number, number], from: number) => {
		for (let i = 0; i <= steps; i++) {
			const a = from + ((i / steps) * Math.PI) / 2;
			points.push({
				x: sx * (w / 2 - rx * k) + Math.cos(a) * rx * k,
				y: sy * (h / 2 - ry * k) + Math.sin(a) * ry * k
			});
		}
	};
	corner(-1, -1, tl, Math.PI);
	corner(1, -1, tr, -Math.PI / 2);
	corner(1, 1, br, 0);
	corner(-1, 1, bl, Math.PI / 2);
	return points.filter((p, i) => {
		const q = points[(i + 1) % points.length];
		return Math.hypot(p.x - q.x, p.y - q.y) > 0.5;
	});
}

/** The corners an element has right now, also halfway through a change. */
export function corners(style: CSSStyleDeclaration, w: number, h: number): Corners {
	const size = (value: string, whole: number) =>
		value.endsWith('%') ? (parseFloat(value) / 100) * whole : parseFloat(value) || 0;
	return [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius
	].map((both) => {
		const [x, y = x] = both.split(' ');
		return [size(x, w), size(y, h)];
	});
}
