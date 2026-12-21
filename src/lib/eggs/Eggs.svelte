<script lang="ts">
	import { flip } from 'svelte/animate';
	import { arrive, leave, shuffle } from '$lib/motion';
	import { onMount } from 'svelte';
	import { quack } from './quack';
	import RubberDuck from './RubberDuck.svelte';
	import { EGGS, TOTAL, eggs, find, recall, type Egg } from './found.svelte';

	let dialog: HTMLDialogElement;

	onMount(() => {
		recall();
		console.log(
			'%c\n            |\n       ___[===]___\n      |__|_o_o_|__|\n  \\=================/\n~~~\\__VVVVVVVVVVVV_/~~~~~~~~~\n\n%cSome words do things here. Try typing "duck".\n',
			'color:#8fd6ef;font-weight:bold',
			'color:inherit'
		);
		const seen = (e: Event) => find((e as CustomEvent<Egg>).detail);
		window.addEventListener('egg', seen);
		return () => window.removeEventListener('egg', seen);
	});

	$effect(() => {
		if (eggs.badge && !dialog.open) dialog.showModal();
	});

	function hop(e: MouseEvent) {
		quack();
		(e.currentTarget as Element).firstElementChild?.animate(
			[{ translate: '0 0' }, { translate: '0 -60px', rotate: '-14deg' }, { translate: '0 0' }],
			{ duration: 520, easing: 'ease-out' }
		);
	}
</script>

{#each eggs.ducks as duck (duck.id)}
	<button
		class="duck"
		aria-label="A rubber duck"
		style:width="{duck.size}px"
		style:animation-duration="{8 + duck.size / 12}s"
		onclick={hop}
		onanimationend={(e) => {
			if (e.target === e.currentTarget) eggs.ducks = eggs.ducks.filter((d) => d !== duck);
		}}
	>
		<span><RubberDuck /></span>
	</button>
{/each}

<div class="notes" role="status">
	{#each eggs.notes as note (note.id)}<p
			in:arrive={{ y: 34, scale: 0.8 }}
			out:leave={{ y: 20 }}
			animate:flip={{ duration: shuffle }}>{note.text}</p
		>{/each}
</div>

{#if eggs.vim}
	<div class="vim" role="status" in:arrive={{ y: 60, scale: 1 }} out:leave={{ y: 60, scale: 1 }}>
		<b>-- INSERT --</b> <span>Leaving is easy, if you know how.</span>
		<button onclick={() => (eggs.vim = false)}>Give up</button>
	</div>
{/if}

<dialog bind:this={dialog} onclose={() => (eggs.badge = false)} aria-labelledby="badge-title">
	<div class="medal"><strong>{TOTAL}/{TOTAL}</strong></div>
	<h2 id="badge-title">You found everything</h2>
	<ul>
		{#each Object.values(EGGS) as name (name)}<li>{name}</li>{/each}
	</ul>
	<form method="dialog"><button class="pill">Keep it</button></form>
</dialog>

<style>
	.duck {
		position: fixed;
		bottom: -6px;
		left: 0;
		z-index: 15;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		animation: cross linear both;
	}

	.duck span {
		display: block;
		transform-origin: 50% 90%;
		animation: bob 0.9s ease-in-out infinite alternate;
	}

	@keyframes cross {
		from {
			transform: translateX(-140px);
		}
		to {
			transform: translateX(calc(100vw + 20px));
		}
	}

	@keyframes bob {
		from {
			rotate: -5deg;
			translate: 0 6px;
		}
		to {
			rotate: 5deg;
		}
	}

	.notes {
		position: fixed;
		left: 50%;
		bottom: 22px;
		z-index: 30;
		display: grid;
		justify-items: center;
		gap: 8px;
		width: max-content;
		max-width: calc(100vw - 32px);
		translate: -50% 0;
		pointer-events: none;
	}

	.notes p {
		padding: 0.75em 1.3em;
		border-radius: 26px;
		background: var(--cream);
		color: var(--ink);
		font-size: 16px;
		font-weight: 650;
		line-height: 1.25;
	}

	@keyframes up {
		from {
			opacity: 0;
			translate: 0 30px;
			scale: 0.8;
		}
	}

	.vim {
		position: fixed;
		inset: auto 0 0;
		z-index: 25;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3em 1.4em;
		padding: 10px 18px;
		background: #16252b;
		color: #e6f2f4;
		font:
			15px 'DM Mono',
			monospace;
	}

	.vim button {
		margin-left: auto;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	dialog {
		width: min(560px, calc(100vw - 32px));
		margin: auto;
		padding: 40px 28px 36px;
		border: 0;
		border-radius: 48px;
		background: var(--amber);
		color: var(--amber-ink);
		text-align: center;
	}

	/* Opens and closes smoothly: it stays on top until it has gone. */
	dialog {
		opacity: 0;
		translate: 0 60px;
		scale: 0.85;
		transition:
			opacity 0.3s,
			translate 0.6s var(--spring),
			scale 0.6s var(--spring),
			overlay 0.6s allow-discrete,
			display 0.6s allow-discrete;
	}

	dialog[open] {
		opacity: 1;
		translate: 0 0;
		scale: 1;
	}

	dialog::backdrop {
		background: rgb(20 12 8 / 0);
		transition:
			background-color 0.4s,
			overlay 0.4s allow-discrete,
			display 0.4s allow-discrete;
	}

	dialog[open]::backdrop {
		background: rgb(20 12 8 / 0.7);
	}

	@starting-style {
		dialog[open] {
			opacity: 0;
			translate: 0 60px;
			scale: 0.85;
		}

		dialog[open]::backdrop {
			background: rgb(20 12 8 / 0);
		}
	}

	.medal {
		display: grid;
		place-items: center;
		width: 190px;
		aspect-ratio: 1;
		margin: 0 auto 26px;
		border-radius: 50%;
		background: var(--red);
		color: #fff4e6;
		animation: morph 7s var(--spring) infinite alternate;
	}

	.medal strong {
		font-size: 50px;
		font-weight: 850;
		font-stretch: 112%;
		letter-spacing: -0.04em;
	}

	@keyframes morph {
		0%,
		20% {
			border-radius: 50%;
			rotate: -8deg;
		}
		35%,
		55% {
			border-radius: 26%;
			rotate: 6deg;
		}
		70%,
		100% {
			border-radius: 50% 8% 50% 50%;
			rotate: -4deg;
		}
	}

	h2 {
		font-size: clamp(34px, 8vw, 50px);
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px;
		margin: 24px 0 28px;
		font-size: 14px;
		font-weight: 600;
	}

	li {
		padding: 0.4em 0.9em;
		border-radius: 99px;
		background: rgb(0 0 0 / 0.12);
	}

	form button {
		border: 0;
		font: inherit;
		font-weight: 650;
		cursor: pointer;
	}

	:global(.debug main *) {
		outline: 1px dashed rgb(255 90 60 / 0.75);
	}

	:global(.debug main > *) {
		outline: 3px solid #59adfa;
	}
</style>
