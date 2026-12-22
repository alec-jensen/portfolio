<script lang="ts">
	import { page } from '$app/state';
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';
	import { elastic } from '$lib/elastic';
	import { find } from '$lib/eggs/found.svelte';
	import { quack } from '$lib/eggs/quack';
	import RubberDuck from '$lib/eggs/RubberDuck.svelte';

	const LOOKS: Pick<BlobProps, 'shape' | 'tone'>[] = [
		{ shape: 'drop', tone: 'amber' },
		{ shape: 'circle', tone: 'sky' },
		{ shape: 'arch', tone: 'red' }
	];
	const missing = $derived(page.status === 404);
	const digits = $derived([...String(page.status)]);

	let pond = $state<HTMLElement>();
	let hops = $state(0);
	/** Where the duck looks: towards the pointer. */
	let left = $state(false);
	let from = { x: 0, y: 0 };

	function look(e: PointerEvent) {
		if (!pond) return;
		const r = pond.getBoundingClientRect();
		const off = e.clientX - (r.left + r.width / 2);
		if (Math.abs(off) > 30) left = off < 0;
	}

	function poke(e: MouseEvent) {
		// Throwing the pond around is not the same as poking the duck.
		if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8 && e.detail) return;
		hops++;
		quack();
		find('lost');
	}
</script>

<svelte:window onpointermove={look} />

<svelte:head>
	<title>{missing ? 'No page here' : 'Something broke'} · Alec Jensen</title>
</svelte:head>

<section>
	<div class="digits">
		{#each digits as digit, i (i)}
			<div class="digit" style:--i={i}>
				{#if digit === '0' && i === 1}
					<div class="blob pond" bind:this={pond} {@attach elastic}>
						<i class="ripple"></i><i class="ripple late"></i>
						<button
							aria-label="A lost rubber duck"
							onpointerdown={(e) => (from = { x: e.clientX, y: e.clientY })}
							onclick={poke}
						>
							<span class="turn" class:left>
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

	/* The zero is a ring of land with water in it. */
	.pond {
		position: relative;
		width: 100%;
		height: 100%;
		border: calc(var(--size) * 0.17) solid var(--cream);
		border-radius: 50%;
		background: #6fc3dc;
		display: grid;
		place-items: center;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
	}

	.ripple {
		position: absolute;
		inset: 24%;
		border: 3px solid #e9fbff;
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
		width: 62%;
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
