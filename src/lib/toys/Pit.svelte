<script lang="ts">
	import { onMount } from 'svelte';
	import { listen } from '$lib/demos/audio.svelte';
	import { Sound } from '$lib/demos/sound';
	import SoundButton from '$lib/demos/SoundButton.svelte';
	import type { Kind, Piece, Pit } from './pit';

	/** The same words as in the list beside it, as shapes to throw about. Only for fun, so hidden from readers. */
	let { items }: { items: string[] } = $props();

	const kinds: Kind[] = ['circle', 'squircle', 'drop', 'circle', 'arch', 'squircle', 'leaf'];
	const tones = ['sky', 'amber', 'cream', 'red', 'lemon'];

	let pit: HTMLElement;
	const nodes: HTMLElement[] = $state([]);

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		const sound = new Sound(['bonk', 'pop', 'shuffle']);
		const quiet = listen(sound, pit);
		let lib: typeof import('./pit') | undefined;
		let world: Pit | undefined;
		let sides: number[] = [];
		let w = 0;
		let frame = 0;
		let last = 0;
		let spare = 0;
		/** Where the box was on the screen, and how fast it was moving, in pixels a step. */
		let top = 0;
		let pace = 0;
		let seen = false;
		let dropped = false;
		let held: { node: HTMLElement; id: number } | null = null;

		const draw = () =>
			world?.pieces.forEach(({ body, off }: Piece, i) => {
				const s = sides[i] / 2;
				nodes[i].style.transform =
					`translate(${body.position.x}px, ${body.position.y}px) rotate(${body.angle}rad) translate(${-off.x - s}px, ${-off.y - s}px)`;
			});
		const tick = (now: number) => {
			frame = 0;
			if (!world) return;
			spare += Math.min(0.05, (now - last) / 1000);
			last = now;
			const steps = Math.floor(spare * 120);
			spare -= steps / 120;
			if (steps) {
				// Scrolling moves the box. Whatever is inside would rather stay where it was.
				const now = pit.getBoundingClientRect().top;
				const moved = Math.abs(now - top) > innerHeight ? 0 : now - top;
				top = now;
				const speed = Math.max(-20, Math.min(20, moved / steps));
				if (Math.abs(speed - pace) > 0.2) world.shake(speed - pace);
				pace = speed;
			}
			for (let i = 0; i < steps; i++) world.step();
			draw();
			// Once everything has come to rest it costs nothing.
			if (!world.still || pace) frame = requestAnimationFrame(tick);
		};
		const run = () => {
			if (frame || !seen || !dropped || still.matches || document.hidden) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const stop = () => {
			cancelAnimationFrame(frame);
			frame = 0;
		};

		const hit = (force: number, size: number) =>
			sound.play('bonk', 0.05 + force * 0.4, Math.max(0.6, Math.min(2.2, 170 / size)), 0.035);

		/** Sizes the shapes to their words and stacks them up above the box, big ones first. */
		const layout = () => {
			const width = pit.clientWidth;
			if (!lib || !width || width === w) return;
			w = width;
			stop();
			const font = Math.max(14, Math.min(30, width / 46));
			sides = nodes.map((node, i) => {
				node.style.fontSize = `${font}px`;
				const text = (node.firstElementChild as HTMLElement).offsetWidth;
				const side = Math.max(text + font * 1.4, font * (3.7 + ((i * 7) % 5) * 0.28));
				node.style.width = node.style.height = `${side}px`;
				node.style.borderRadius = lib!.CORNERS[kinds[i % kinds.length]]
					.map((c) => `${c * 100}%`)
					.join(' ');
				return side;
			});
			const area = sides.reduce((sum, s) => sum + s * s, 0);
			const h = Math.round(Math.max(320, (area * 1.05) / w + font * 9));
			pit.style.height = `${h}px`;
			world = new lib.Pit(w, h, hit);
			const order = sides.map((_, i) => i).sort((a, b) => sides[b] - sides[a]);
			const places: { x: number; y: number }[] = [];
			let x = 6;
			let y = 0;
			let row = 0;
			for (const i of order) {
				if (x + sides[i] + 6 > w) {
					x = 6;
					y -= row;
					row = 0;
				}
				places[i] = { x: x + sides[i] / 2, y: y - sides[i] / 2 - 10 - Math.random() * 30 };
				x += sides[i] + 8;
				row = Math.max(row, sides[i] + 44);
			}
			sides.forEach((side, i) =>
				world!.add(
					kinds[i % kinds.length],
					side,
					places[i].x,
					places[i].y,
					(((i * 37) % 17) - 8) / 60
				)
			);
			if (still.matches) for (let i = 0; i < 1500 && !world.still; i++) world.step();
			draw();
			run();
		};

		const at = (e: PointerEvent) => {
			const box = pit.getBoundingClientRect();
			const inside = (v: number, most: number) => Math.max(4, Math.min(most - 4, v));
			return [
				inside(e.clientX - box.left, box.width),
				inside(e.clientY - box.top, box.height)
			] as const;
		};
		const down = (e: PointerEvent) => {
			if (held || e.button !== 0 || still.matches || !world) return;
			const node = (e.target as Element).closest<HTMLElement>('.shape');
			if (!node) return;
			e.preventDefault();
			world.grab(world.pieces[nodes.indexOf(node)], ...at(e));
			held = { node, id: e.pointerId };
			node.setPointerCapture(e.pointerId);
			node.classList.add('held');
			sound.play('pop', 0.5);
			run();
		};
		const move = (e: PointerEvent) => {
			if (held?.id === e.pointerId) world?.drag(...at(e));
		};
		const up = (e: PointerEvent) => {
			if (held?.id !== e.pointerId) return;
			held.node.classList.remove('held');
			held = null;
			const speed = world?.release() ?? 0;
			if (speed > 7) sound.play('shuffle', Math.min(0.6, speed / 40), 1.1);
			run();
		};
		pit.addEventListener('pointerdown', down);
		pit.addEventListener('pointermove', move);
		pit.addEventListener('pointerup', up);
		pit.addEventListener('pointercancel', up);

		const size = new ResizeObserver(layout);
		let gone = false;
		const load = async () => {
			// The shapes are sized to their words, so the font has to be there first.
			const [code] = await Promise.all([import('./pit'), document.fonts.ready]);
			if (gone) return;
			lib = code;
			layout();
			pit.dataset.ready = '';
			size.observe(pit);
			scroll();
		};
		let loading = false;
		const sight = new IntersectionObserver(
			(entries) => {
				const e = entries[entries.length - 1];
				if (e.isIntersecting && !loading) {
					loading = true;
					load();
				}
				scroll();
			},
			{ rootMargin: '500px 0px' }
		);
		/** The observer looks further than the screen, so scrolling decides when they drop. */
		const scroll = () => {
			const box = pit.getBoundingClientRect();
			seen = box.top < innerHeight && box.bottom > 0;
			if (!seen) {
				top = box.top;
				pace = 0;
				return stop();
			}
			if (!dropped && box.top < innerHeight - Math.min(160, box.height * 0.4)) {
				dropped = true;
				top = box.top;
			}
			run();
		};
		sight.observe(pit);
		window.addEventListener('scroll', scroll, { passive: true });
		document.addEventListener('visibilitychange', scroll);

		return () => {
			gone = true;
			stop();
			size.disconnect();
			sight.disconnect();
			window.removeEventListener('scroll', scroll);
			document.removeEventListener('visibilitychange', scroll);
			quiet();
		};
	});
</script>

<div class="frame">
	<div class="pit" bind:this={pit} aria-hidden="true">
		{#each items as item, i (item)}
			<div class={['shape', tones[i % tones.length]]} bind:this={nodes[i]}>
				<span>{item}</span>
			</div>
		{/each}
	</div>
	<SoundButton />
</div>

<style>
	.frame {
		position: relative;
	}

	.pit {
		position: relative;
		height: 420px;
		overflow: hidden;
		border-radius: var(--radius-in);
		background: var(--box);
		user-select: none;
		-webkit-user-select: none;
	}

	.shape {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		place-items: center;
		visibility: hidden;
		cursor: grab;
		touch-action: none;
		-webkit-touch-callout: none;
		font-weight: 800;
		font-stretch: 106%;
		letter-spacing: -0.02em;
		line-height: 1;
		transform-origin: 0 0;
		will-change: transform;
	}

	.pit:global([data-ready]) .shape {
		visibility: visible;
	}

	.shape span {
		white-space: nowrap;
	}

	.shape:global(.held) {
		cursor: grabbing;
		z-index: 2;
	}

	.sky {
		background: var(--sky);
		color: var(--sky-ink);
	}

	.amber {
		background: var(--amber);
		color: var(--amber-ink);
	}

	.cream {
		background: var(--cream);
		color: var(--ink);
	}

	.red {
		background: var(--red);
		color: #fff4e6;
	}

	.lemon {
		background: var(--lemon);
		color: var(--lemon-ink);
	}
</style>
