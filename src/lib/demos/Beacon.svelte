<script lang="ts">
	import { onMount } from 'svelte';
	import Change from '$lib/components/Change.svelte';
	import { still } from '$lib/motion';
	import { listen } from './audio.svelte';
	import { Town, dice, type Happening, type Person } from './beacon';
	import { arrowMove, clamp } from './drag';
	import { Sound } from './sound';
	import SoundButton from './SoundButton.svelte';
	import { TownView } from './town';

	const SEED = 11;
	const sound = new Sound(['blip', 'chime', 'pop', 'plop']);

	let canvas: HTMLCanvasElement;
	let stage: HTMLElement;
	let town: Town;
	let view: TownView;
	let phones = $state(0);
	let hops = $state<number | null>(null);
	let lit = $state(false);
	let ratio = $state<number>();

	const status = $derived(
		hops !== null
			? hops
				? `Delivered in ${hops} ${hops === 1 ? 'hop' : 'hops'}`
				: 'Delivered from an area with signal'
			: phones
				? `${phones} ${phones === 1 ? 'phone has' : 'phones have'} the message`
				: 'Click a person to send an SOS'
	);

	let drag: { it: Person | 'tower'; x: number; y: number; far: number; id: number } | null = null;
	let wake = () => {};

	const where = (e: { clientX: number; clientY: number }) => {
		const r = canvas.getBoundingClientRect();
		return {
			x: ((e.clientX - r.left) / r.width) * town.w,
			y: ((e.clientY - r.top) / r.height) * town.h,
			// A fingertip, in the town's own units.
			tip: (22 / r.width) * town.w
		};
	};

	function find(p: ReturnType<typeof where>) {
		let best: Person | 'tower' | null = null;
		let near = Math.max(30, p.tip);
		for (const one of town.people) {
			const d = Math.hypot(one.x - p.x, one.y - 20 - p.y);
			if (d < near) [near, best] = [d, one];
		}
		const { tower } = town;
		if (!best && Math.abs(tower.x - p.x) < 34 && p.y < tower.y + 26 && p.y > tower.y - 90)
			best = 'tower';
		return best;
	}

	function heard(all: Happening[]) {
		for (const h of all) {
			if (h.kind === 'ring') view.ring(h.at);
			else if (h.kind === 'pass') sound.play('blip', 0.35, 0.9 + h.hops * 0.12, 0.05);
			else {
				hops = town.route.length - 1;
				sound.play('chime', 0.55);
			}
		}
		if (all.length) phones = town.carriers.length;
	}

	function send(p: Person = town.farthest()) {
		town.send(p);
		hops = null;
		phones = 1;
		sound.play('blip', 0.5, 0.7);
		if (still()) {
			// No walking about: straight to how it ends.
			for (let i = 0; i < 6000 && town.done < 3; i++) heard(town.step(1 / 60));
			view.draw(0, 9);
		} else wake();
	}

	function down(e: PointerEvent) {
		if (drag || e.button || !town) return;
		const p = where(e);
		const it = find(p);
		if (!it) return;
		const at = it === 'tower' ? town.tower : it;
		drag = { it, x: at.x - p.x, y: at.y - p.y, far: 0, id: e.pointerId };
		canvas.setPointerCapture(e.pointerId);
	}

	function move(e: PointerEvent) {
		if (!town) return;
		const p = where(e);
		if (drag?.id !== e.pointerId) {
			if (drag || e.pointerType !== 'mouse') return;
			view.near = find(p);
			canvas.style.cursor = view.near ? 'grab' : '';
			return;
		}
		const { it } = drag;
		const at = it === 'tower' ? town.tower : it;
		const x = p.x + drag.x;
		const y = p.y + drag.y;
		if (!drag.far && Math.hypot(x - at.x, y - at.y) < p.tip * 0.35) return;
		if (!drag.far) sound.play('pop', 0.4);
		drag.far = 1;
		canvas.style.cursor = 'grabbing';
		if (it === 'tower') place(x, y);
		else {
			it.held = true;
			it.x = clamp(x, 14, town.w - 14);
			it.y = clamp(y, 46, town.h - 6);
		}
	}

	function up(e: PointerEvent) {
		if (drag?.id !== e.pointerId) return;
		const { it, far } = drag;
		drag = null;
		canvas.style.cursor = '';
		if (it !== 'tower' && it.held) town.drop(it);
		if (far) sound.play('plop', 0.4);
		else if (it !== 'tower' && e.type === 'pointerup') send(it);
		if (still()) view.draw(0, 9);
	}

	function place(x: number, y: number) {
		town.tower.x = clamp(x, 40, town.w - 40);
		town.tower.y = clamp(y, 90, town.h - 24);
	}

	function keys(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			return send();
		}
		const d = arrowMove(e, 24);
		if (!d) return;
		place(town.tower.x + d.dx, town.tower.y + d.dy);
		if (still()) view.draw(0, 9);
	}

	onMount(() => {
		let frame = 0;
		let last = 0;
		let seen = false;
		let started = false;
		let width = 0;
		let first = 0;

		const tick = (now: number) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			heard(town.step(dt));
			view.draw(now / 1000, dt);
			frame = seen && !document.hidden ? requestAnimationFrame(tick) : 0;
		};
		wake = () => {
			if (frame || !seen || document.hidden || !town || still()) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const size = new ResizeObserver(() => {
			const now = stage.clientWidth;
			if (!now || now === width) return;
			width = now;
			const cols = Math.max(3, Math.min(7, Math.round(now / 158)));
			const rows = cols < 5 ? 4 : 3;
			if (town?.cols !== cols) {
				town = new Town(cols, rows, dice(SEED));
				view = new TownView(canvas, town, SEED);
				ratio = cols / rows;
				drag = null;
				phones = 0;
				hops = null;
			}
			view.size(now);
			view.draw(0, 0);
			lit = true;
		});
		size.observe(stage);
		const sight = new IntersectionObserver(
			([e]) => {
				seen = e.isIntersecting;
				wake();
				// Send the first one when somebody can actually see it.
				if (e.intersectionRatio > 0.6 && !started) {
					started = true;
					first = window.setTimeout(() => !town.sender && send(), 900);
				}
			},
			{ threshold: [0, 0.65] }
		);
		sight.observe(stage);
		document.addEventListener('visibilitychange', wake);
		// A finger on a person or the tower moves it. Anywhere else it scrolls the page.
		const touch = (e: TouchEvent) => {
			if (town && find(where(e.touches[0]))) e.preventDefault();
		};
		canvas.addEventListener('touchstart', touch, { passive: false });
		document.fonts.ready.then(() => town && view.draw(0, 0));
		const quiet = listen(sound, stage);
		return () => {
			cancelAnimationFrame(frame);
			clearTimeout(first);
			size.disconnect();
			sight.disconnect();
			document.removeEventListener('visibilitychange', wake);
			canvas.removeEventListener('touchstart', touch);
			quiet();
		};
	});
</script>

<div class="demo">
	<div class={['stage', { lit }]} bind:this={stage} style:--ratio={ratio}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<canvas
			bind:this={canvas}
			tabindex="0"
			role="application"
			aria-label="A town without power, seen from above, with one cell tower that works. Enter sends an SOS, and the arrow keys move the tower."
			onpointerdown={down}
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
			onpointerleave={() => view && (view.near = null)}
			onkeydown={keys}
		></canvas>
	</div>
	<div class="bar">
		<p aria-live="polite">
			<Change text={status} />
			<small>Drag people or the cell tower to test the range.</small>
		</p>
		<div class="buttons">
			<SoundButton inline />
			<button class="pill" onclick={() => send()}>Send SOS</button>
		</div>
	</div>
</div>

<style>
	.demo {
		overflow: hidden;
		border-radius: var(--radius-in);
		background: #0b1e26;
		color: var(--cream);
	}

	.stage {
		position: relative;
		/* So that nothing moves when the size of the town is worked out. */
		aspect-ratio: var(--ratio, 2.3333);
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.6s;
		touch-action: pan-y;
		user-select: none;
	}

	.lit canvas {
		opacity: 1;
	}

	canvas:focus-visible {
		outline-offset: -6px;
	}

	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px 24px;
		padding: 16px 18px 18px clamp(20px, 2.2vw, 34px);
	}

	.bar p {
		font-size: clamp(19px, 1.7vw, 26px);
		font-weight: 750;
		line-height: 1.2;
	}

	small {
		display: block;
		margin-top: 4px;
		font-size: 15px;
		font-weight: 450;
		line-height: 1.35;
		opacity: 0.75;
	}

	.buttons {
		flex: none;
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.pill {
		background: var(--red);
		color: #fff4e6;
	}

	@media (max-width: 620px) {
		.stage {
			aspect-ratio: var(--ratio, 0.75);
		}

		.bar {
			flex-direction: column;
			align-items: stretch;
			padding: 16px;
		}

		.buttons {
			justify-content: space-between;
		}
	}
</style>
