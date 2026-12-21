import type { Attachment } from 'svelte/attachments';

/**
 * Lets you grab something, stretch it around and let go. It leans towards a nearby cursor, squashes in the
 * direction it moves, and springs home. A drag never counts as a click, so links keep working.
 */
export const elastic: Attachment<HTMLElement> = (node) => {
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	let x = 0;
	let y = 0;
	let vx = 0;
	let vy = 0;
	let tx = 0;
	let ty = 0;
	let grab: { id: number; x: number; y: number } | null = null;
	let moved = 0;
	let frame = 0;
	let last = 0;
	/** Set while it obeys gravity instead: where the floor is, and for how long. */
	let fall: { floor: number; until: number } | null = null;

	const step = (now: number) => {
		const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
		last = now;
		const stiffness = grab ? 420 : 130;
		const damping = grab ? 32 : 9;
		if (fall && (grab || now > fall.until)) fall = null;
		if (fall) {
			vy += 3600 * dt;
			vx *= Math.exp(-dt * 0.6);
		} else {
			vx += ((tx - x) * stiffness - vx * damping) * dt;
			vy += ((ty - y) * stiffness - vy * damping) * dt;
		}
		x += vx * dt;
		y += vy * dt;
		if (fall && y > fall.floor) {
			y = fall.floor;
			vy = Math.abs(vy) > 120 ? -vy * 0.5 : 0;
			vx *= 0.8;
		}
		const stretch = Math.min(0.24, Math.hypot(vx, vy) / 5200);
		const angle = Math.atan2(vy, vx);
		node.style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad) scale(${1 + stretch}, ${1 - stretch}) rotate(${-angle}rad)`;
		const resting = Math.hypot(vx, vy) < 2 && Math.hypot(tx - x, ty - y) < 0.3;
		if (resting && !grab && !fall) {
			frame = 0;
			if (!tx && !ty) node.style.transform = '';
			return;
		}
		frame = requestAnimationFrame(step);
	};
	const wake = () => {
		if (frame || still.matches) return;
		last = performance.now();
		frame = requestAnimationFrame(step);
	};

	const down = (e: PointerEvent) => {
		if (e.button !== 0 || still.matches) return;
		grab = { id: e.pointerId, x: e.clientX - x, y: e.clientY - y };
		moved = 0;
	};
	const move = (e: PointerEvent) => {
		if (grab?.id === e.pointerId) {
			const nx = e.clientX - grab.x;
			const ny = e.clientY - grab.y;
			moved = Math.max(moved, Math.hypot(nx, ny));
			if (moved > 6 && !node.hasPointerCapture(e.pointerId)) node.setPointerCapture(e.pointerId);
			tx = nx;
			ty = ny;
			wake();
		} else if (e.pointerType === 'mouse') {
			const r = node.getBoundingClientRect();
			tx = (e.clientX - (r.left + r.width / 2)) * 0.07;
			ty = (e.clientY - (r.top + r.height / 2)) * 0.07;
			wake();
		}
	};
	const release = () => {
		grab = null;
		tx = ty = 0;
		wake();
	};
	const click = (e: MouseEvent) => {
		if (moved > 6) {
			e.preventDefault();
			e.stopImmediatePropagation();
		}
		moved = 0;
	};
	const drop = () => {
		const r = node.getBoundingClientRect();
		if (r.bottom < 0 || r.top > innerHeight || still.matches) return;
		fall = { floor: y + innerHeight - r.bottom - 6, until: performance.now() + 5000 };
		vx = (Math.random() - 0.5) * 300;
		vy = -250;
		wake();
	};
	const noGhost = (e: Event) => e.preventDefault();

	node.addEventListener('pointerdown', down);
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerup', release);
	node.addEventListener('pointercancel', release);
	node.addEventListener('pointerleave', () => !grab && release());
	node.addEventListener('click', click, true);
	node.addEventListener('dragstart', noGhost);
	node.addEventListener('fall', drop);
	return () => cancelAnimationFrame(frame);
};
