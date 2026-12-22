import type { Point } from './shape';

/** Pixels in an em while measuring. */
const S = 200;
/** How far the outline may stray from the letter, in those pixels. */
const LOOSE = 2;

/** Fewer points, but still the same line to within `LOOSE`. */
function simplify(points: Point[]): Point[] {
	if (points.length < 3) return points;
	const a = points[0];
	const b = points[points.length - 1];
	const long = Math.hypot(b.x - a.x, b.y - a.y);
	let far = 0;
	let at = 0;
	points.forEach((p, i) => {
		const d = long
			? Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / long
			: Math.hypot(p.x - a.x, p.y - a.y);
		if (d > far) [far, at] = [d, i];
	});
	if (far <= LOOSE) return [a, b];
	return [...simplify(points.slice(0, at + 1)), ...simplify(points.slice(at)).slice(1)];
}

/**
 * The outline of a letter with every bay in it, but without the holes in an A or an e: nothing could get in there.
 * Measured from its left edge and its baseline, in ems.
 */
export function outline(pen: CanvasRenderingContext2D, letter: string, font: string) {
	const { canvas } = pen;
	const wide = (canvas.width = canvas.height = S * 2);
	pen.font = `800 ${S}px ${font}`;
	pen.fillText(letter, S / 2, S * 1.3);
	const { data } = pen.getImageData(0, 0, wide, wide);
	const ink = (x: number, y: number) =>
		x >= 0 && y >= 0 && x < wide && y < wide && data[(y * wide + x) * 4 + 3] > 128;

	let start = 0;
	while (start < wide * wide && !ink(start % wide, Math.floor(start / wide))) start++;
	const first = { x: start % wide, y: Math.floor(start / wide) };
	const trail: Point[] = [];
	if (start < wide * wide) {
		// Walks along the edges of the pixels with the ink always on the right.
		let { x, y } = first;
		let [dx, dy] = [1, 0];
		do {
			trail.push({ x, y });
			x += dx;
			y += dy;
			// The pixels ahead, on either side of the line it is walking on.
			const right = ink(x + (dx - dy - 1) / 2, y + (dy + dx - 1) / 2);
			const left = ink(x + (dx + dy - 1) / 2, y + (dy - dx - 1) / 2);
			if (left) [dx, dy] = [dy, -dx];
			else if (!right) [dx, dy] = [-dy, dx];
		} while (x !== first.x || y !== first.y);
	}
	// Two halves, because a line that ends where it starts has no direction.
	const half = trail.length >> 1;
	const points = [
		...simplify(trail.slice(0, half + 1)).slice(0, -1),
		...simplify([...trail.slice(half), first]).slice(0, -1)
	];
	return {
		points: points.map((p) => ({ x: p.x / S - 0.5, y: p.y / S - 1.3 })),
		advance: pen.measureText(letter).width / S
	};
}
