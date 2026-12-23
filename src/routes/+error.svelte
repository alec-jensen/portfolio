<script lang="ts">
	import { page } from '$app/state';
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';
	import { elastic } from '$lib/elastic';
	import { find } from '$lib/eggs/found.svelte';
	import { quack } from '$lib/eggs/quack';
	import RubberDuck from '$lib/eggs/RubberDuck.svelte';
	import type { DuckView } from '$lib/eggs/duck';
	import { still } from '$lib/motion';
	import { settled } from '$lib/pages';

	const LOOKS: Pick<BlobProps, 'shape' | 'tone'>[] = [
		{ shape: 'drop', tone: 'amber' },
		{ shape: 'circle', tone: 'sky' },
		{ shape: 'arch', tone: 'red' }
	];
	/**
	 * From the middle of a digit's text box to the middle of its ink, in ems, for this font at this weight and width.
	 * Measured from the rendered glyphs: side bearings and the negative letter spacing put them off centre.
	 */
	const OFF = [
		[-0.022, 0.021],
		[0.008, 0.018],
		[-0.023, 0.028],
		[-0.024, 0.018],
		[-0.02, 0.022],
		[-0.027, 0.012],
		[-0.024, 0.013],
		[-0.025, 0.019],
		[-0.023, 0.018],
		[-0.021, 0.023]
	];
	const missing = $derived(page.status === 404);
	const digits = $derived([...String(page.status)]);

	let pond = $state<HTMLElement>();
	let hops = $state(0);
	/** Where the duck looks: towards the pointer. */
	let left = $state(false);
	let from = { x: 0, y: 0 };

	let canvas = $state<HTMLCanvasElement>();
	let view: DuckView | undefined;
	/** The flat duck stays until the real one is there, and for good where there is no WebGL. */
	let solid = $state(false);
	$effect(() => {
		if (!canvas) return;
		let gone = false;
		const on = canvas;
		(async () => {
			const { DuckView } = await import('$lib/eggs/duck');
			await settled();
			if (gone) return;
			view = new DuckView(on, still());
			solid = true;
		})().catch(() => {});
		return () => {
			gone = true;
			view?.destroy();
			view = undefined;
		};
	});

	function look(e: PointerEvent) {
		if (!pond) return;
		const r = pond.getBoundingClientRect();
		const off = e.clientX - (r.left + r.width / 2);
		if (Math.abs(off) > 30) left = off < 0;
		view?.watch(
			off / (innerWidth * 0.4),
			(e.clientY - (r.top + r.height / 2)) / (innerHeight * 0.45)
		);
	}

	function poke(e: MouseEvent) {
		// Throwing the pond around is not the same as poking the duck.
		if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8 && e.detail) return;
		hops++;
		view?.poke();
		quack();
		find('lost');
	}
</script>

<svelte:window onpointermove={look} />

<svelte:head>
	<title>{missing ? 'No page here' : 'Something broke'} · Alec Jensen</title>
</svelte:head>

<section data-no-snap>
	<div class="digits">
		{#each digits as digit, i (i)}
			<div
				class="digit"
				style:--i={i}
				style:--dx="{OFF[+digit][0]}em"
				style:--dy="{OFF[+digit][1]}em"
			>
				{#if digit === '0' && i === 1}
					<div class="blob pond" bind:this={pond} {@attach elastic}>
						<div class="water" aria-hidden="true">
							<svg viewBox="0 0 100 100">
								<rect width="100" height="100" fill="#85cde0" />
								<path
									d="M0 0H100V20C86 27 76 14 62 19S36 33 22 27S6 27 0 32ZM0 70C12 62 22 74 36 74S58 62 72 69S92 72 100 64V80C88 89 76 80 62 85S34 90 22 84S6 86 0 90Z"
									fill="#69b1c9"
								/>
								<path
									d="M0 42C12 35 22 46 36 43S60 30 74 37S92 39 100 33V50C90 58 78 49 66 54S40 62 26 56S8 57 0 61ZM0 96C20 88 34 99 52 95S80 88 100 93V100H0Z"
									fill="#aae2ef"
								/>
								<g fill="none" stroke="#f6feff" stroke-width="2.4" stroke-linecap="round">
									<path d="M17 22q6-5 12 0t12 0" />
									<path d="M66 29q5-4 10 0" />
									<path d="M8 52q5-4 10 0" />
									<path d="M78 57q6-5 12 0" />
									<path d="M30 85q6-5 12 0t12 0" />
									<path d="M68 79q4-3 8 0" />
								</g>
								<!-- Where the duck sits: its shadow and a collar of foam. -->
								<ellipse cx="50" cy="71" rx="33" ry="7.5" fill="#4f93ad" />
								<path
									d="M15 68q1 6 9 6q6 5 14 2q7 5 14 1q8 4 14 0q9 2 13-3q6-1 5-6"
									fill="none"
									stroke="#f6feff"
									stroke-width="2.4"
									stroke-linecap="round"
								/>
							</svg>
							<i class="ripple"></i><i class="ripple late"></i>
						</div>
						<button
							aria-label="A lost rubber duck"
							onpointerdown={(e) => (from = { x: e.clientX, y: e.clientY })}
							onclick={poke}
						>
							<canvas bind:this={canvas} class={{ solid }}></canvas>
							<span class={['turn', { left, solid }]}>
								{#key hops}<span class={['duck', { hop: hops }]}><RubberDuck /></span>{/key}
							</span>
						</button>
					</div>
				{:else}
					<Blob {...LOOKS[i % 3]} big={[digit]} />
				{/if}
			</div>
		{/each}
	</div>

	<div class="text">
		<h1>{missing ? 'There’s no page here' : 'Something broke'}</h1>
		<p>{missing ? 'Just a duck.' : 'Sorry, that’s my fault.'}</p>
		<a class="pill" href="/">Back to the start</a>
	</div>
</section>

<style>
	canvas {
		position: absolute;
		left: -28%;
		top: -62%;
		width: 156%;
		height: 172%;
		opacity: 0;
		pointer-events: none;
	}

	canvas.solid {
		opacity: 1;
	}

	.turn.solid {
		visibility: hidden;
	}

	section {
		--size: min(29vw, 46svh);
		min-height: calc(100svh - 90px);
		padding-block: 10px 40px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(26px, 5svh, 60px);
	}

	.digits {
		display: flex;
		gap: calc(var(--size) * 0.05);
	}

	.digit {
		--big: 86cqw;
		width: var(--size);
		height: var(--size);
		animation: land 1s var(--spring) backwards;
		animation-delay: calc(var(--i) * 110ms);
	}

	@keyframes land {
		from {
			translate: 0 -110svh;
			rotate: calc((var(--i) - 1) * 50deg);
		}
	}

	/* Centred by what you see of the digit, whatever the shape would otherwise do with it. */
	.digit :global(.blob.blob) {
		padding: 0;
		align-items: center;
	}

	.digit :global(.blob strong) {
		translate: var(--dx) var(--dy);
	}

	/* The zero is a ring of land with water in it, inked like the boat demo. */
	.pond {
		--line: clamp(3px, var(--size) * 0.014, 6px);
		position: relative;
		width: 100%;
		height: 100%;
		border: calc(var(--size) * 0.17) solid var(--cream);
		border-radius: 50%;
		box-shadow:
			0 0 0 var(--line) #16252b,
			inset 0 0 0 var(--line) #16252b;
		display: grid;
		place-items: center;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
	}

	.water {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border: var(--line) solid #16252b;
		border-radius: 50%;
	}

	.water svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.ripple {
		position: absolute;
		inset: 24%;
		border: 3px solid #f6feff;
		border-radius: 50%;
		animation: ripple 3.4s ease-out infinite;
	}

	.late {
		animation-delay: -1.7s;
	}

	@keyframes ripple {
		from {
			scale: 0.5;
			opacity: 0.9;
		}
		to {
			scale: 1.75;
			opacity: 0;
		}
	}

	button {
		position: relative;
		width: 70%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		animation: bob 1.3s ease-in-out infinite alternate;
	}

	@keyframes bob {
		from {
			rotate: -5deg;
			translate: 0 5%;
		}
		to {
			rotate: 5deg;
			translate: 0 -3%;
		}
	}

	.turn,
	.duck {
		display: block;
	}

	.turn {
		transition: scale 0.5s var(--spring);
	}

	.left {
		scale: -1 1;
	}

	.hop {
		animation: hop 0.9s var(--spring);
	}

	@keyframes hop {
		40% {
			translate: 0 -75%;
			rotate: -200deg;
		}
		to {
			rotate: -360deg;
		}
	}

	.text {
		display: grid;
		justify-items: center;
		gap: 14px;
		text-align: center;
	}

	h1 {
		font-size: clamp(32px, 5vw, 76px);
	}

	p {
		margin-bottom: 8px;
	}

	@media (max-height: 480px) {
		section {
			--size: min(27vw, 42svh);
			gap: 14px;
		}

		p {
			display: none;
		}

		h1 {
			font-size: 28px;
		}
	}

	@media (orientation: portrait) and (max-width: 860px) {
		section {
			--size: min(50vw, 20svh);
		}

		.digits {
			flex-direction: column;
			gap: 0;
			width: min(86vw, calc(var(--size) * 1.9));
		}

		.digit:nth-child(2) {
			align-self: center;
		}

		.digit:nth-child(3) {
			align-self: flex-end;
		}
	}
</style>
