<script lang="ts">
	import Change from '$lib/components/Change.svelte';
	import { follow, unfold } from '$lib/motion';
	import { onMount } from 'svelte';
	import { listen } from './audio.svelte';
	import { Sound } from './sound';
	import SoundButton from './SoundButton.svelte';

	const NEEDED = 5;
	const sound = new Sound(['nope', 'fanfare', 'pop']);
	/** The same four notes every time, so that you can play by ear. */
	const NOTES = [392, 330, 262, 196];
	let root: HTMLElement;
	const pads = ['green', 'red', 'yellow', 'blue'];

	let sequence = $state<number[]>([]);
	let lit = $state<number | null>(null);
	let turn = $state<'idle' | 'watch' | 'play' | 'won' | 'lost'>('idle');
	let at = 0;
	const timers = new Set<number>();

	const message = $derived(
		{
			idle: 'Your files are locked.',
			watch: 'Watch.',
			play: `Your turn. ${sequence.length} of ${NEEDED}.`,
			won: 'You’re human. Here are your files.',
			lost: 'Access denied.'
		}[turn]
	);

	function later(ms: number, fn: () => void) {
		const id = window.setTimeout(() => {
			timers.delete(id);
			fn();
		}, ms);
		timers.add(id);
	}

	function begin() {
		timers.forEach(clearTimeout);
		timers.clear();
		sequence = [];
		next();
	}

	function next() {
		sequence.push(Math.floor(Math.random() * 4));
		turn = 'watch';
		at = 0;
		sequence.forEach((pad, i) => {
			later(520 + i * 520, () => {
				lit = pad;
				sound.note(NOTES[pad], 0.3);
			});
			later(520 + i * 520 + 340, () => (lit = null));
		});
		later(520 + sequence.length * 520, () => (turn = 'play'));
	}

	function press(pad: number) {
		if (turn !== 'play') return;
		lit = pad;
		later(170, () => (lit = null));
		if (sequence[at] !== pad) {
			turn = 'lost';
			sound.play('nope', 0.4);
			return;
		}
		sound.note(NOTES[pad], 0.16);
		if (++at === sequence.length) {
			if (sequence.length === NEEDED) {
				turn = 'won';
				sound.play('fanfare', 0.6, 1, 0.5, 0.25);
			} else {
				turn = 'watch';
				later(500, next);
			}
		}
	}

	onMount(() => {
		const quiet = listen(sound, root);
		return () => {
			quiet();
			timers.forEach(clearTimeout);
		};
	});
</script>

<div class={['demo', turn]} bind:this={root}>
	<div class="pads">
		{#each pads as pad, i (pad)}
			<button
				class={[pad, { lit: lit === i }]}
				aria-label={pad}
				aria-disabled={turn !== 'play'}
				onclick={() => press(i)}
			></button>
		{/each}
	</div>
	<div class="side">
		<p aria-live="polite"><Change text={message} block /></p>
		{#if turn !== 'watch' && turn !== 'play'}
			<button class="pill" transition:unfold onclick={begin}
				>{turn === 'idle' ? 'Prove you’re human' : 'Again'}</button
			>
		{/if}
		<div class="switch"><SoundButton inline /></div>
	</div>
</div>

<style>
	.demo {
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		padding: clamp(20px, 2.6vw, 40px);
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: clamp(20px, 3vw, 44px);
	}

	.pads {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		width: 100%;
		max-width: min(320px, 28svh);
		aspect-ratio: 1;
		transition: rotate 0.9s var(--spring);
	}

	.won .pads {
		rotate: 180deg;
	}

	.pads button {
		background: var(--c);
		opacity: 0.5;
		transition:
			opacity 0.12s,
			border-radius 0.5s var(--spring);
	}

	.pads button:nth-child(1) {
		border-radius: 100% 22px 22px 22px;
	}

	.pads button:nth-child(2) {
		border-radius: 22px 100% 22px 22px;
	}

	.pads button:nth-child(3) {
		border-radius: 22px 22px 22px 100%;
	}

	.pads button:nth-child(4) {
		border-radius: 22px 22px 100% 22px;
	}

	.play .pads button:hover {
		opacity: 0.72;
	}

	.pads .lit,
	.play .pads .lit,
	.won .pads button {
		opacity: 1;
	}

	.pads .lit {
		border-radius: 28px;
	}

	.green {
		--c: #58b377;
	}

	.red {
		--c: #f0563f;
	}

	.yellow {
		--c: var(--amber);
	}

	.blue {
		--c: var(--sky);
	}

	.side p {
		font-weight: 750;
		font-size: clamp(22px, 2.1vw, 34px);
		line-height: 1.1;
		letter-spacing: -0.02em;
		margin-bottom: 22px;
	}

	.switch {
		margin-top: 18px;
	}

	@media (max-width: 520px) {
		.pads {
			max-width: 320px;
		}

		.demo {
			grid-template-columns: 1fr;
		}
	}
</style>
