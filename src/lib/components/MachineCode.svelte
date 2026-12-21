<script lang="ts">
	import Count from './Count.svelte';
	import { onMount } from 'svelte';
	import { source, assembly } from '$lib/data/fibonacci';
	import { listen } from '$lib/demos/audio.svelte';
	import { Sound } from '$lib/demos/sound';
	import SoundButton from '$lib/demos/SoundButton.svelte';

	const sound = new Sound(['blip']);
	let root: HTMLElement;
	onMount(() => listen(sound, root));

	let active = $state(2);
	let output: HTMLElement;

	function show(line: number) {
		if (!line) return;
		if (line !== active) sound.play('blip', 0.14, 0.8 + line * 0.09, 0.06);
		active = line;
		const first = output.querySelector<HTMLElement>(`[data-line="${line}"]`);
		if (first) output.scrollTo({ top: first.offsetTop - 26, behavior: 'smooth' });
	}

	const count = $derived(
		assembly.filter(([line, text]) => line === active && text.startsWith(' ')).length
	);
</script>

<div class="both" bind:this={root}>
	<div class="source">
		{#each source as { line, html }, i (i)}
			{#if line}
				<button
					class:on={line === active}
					aria-pressed={line === active}
					onpointerenter={() => show(line)}
					onfocus={() => show(line)}
					onclick={() => show(line)}>{@html html}</button
				>
			{:else}
				<span>{@html html}</span>
			{/if}
		{/each}
		<div class="foot">
			<p aria-live="polite"><Count value={count} /> instructions</p>
			<SoundButton inline />
		</div>
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre bind:this={output} tabindex="0" aria-label="x86-64 output"
		><code
			>{#each assembly as [line, text], i (i)}<span data-line={line} class:on={line === active}
					>{text}</span
				>{/each}</code
		></pre
	>
</div>

<style>
	.both {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		overflow: hidden;
	}

	.source {
		padding: 30px;
		font-family: var(--code);
		font-size: clamp(14px, 1.3vw, 19px);
		line-height: 1.75;
		display: flex;
		flex-direction: column;
	}

	.source > * {
		white-space: pre;
		text-align: left;
		font: inherit;
		padding: 0 14px;
		border-radius: 10px;
	}

	button {
		transition: background 0.25s;
	}

	.source .on {
		background: rgba(255, 158, 122, 0.24);
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 20px;
		margin-top: auto;
		padding-top: 24px;
	}

	.source p {
		opacity: 0.7;
		font-size: 15px;
	}

	.source :global(b) {
		font-weight: 400;
		color: #ff9e7a;
	}

	.source :global(i) {
		font-style: normal;
		color: var(--lemon);
	}

	pre {
		position: relative;
		height: 400px;
		overflow: auto;
		padding: 26px 28px;
		font-size: 13px;
		line-height: 1.6;
		background: rgba(0, 0, 0, 0.32);
		scrollbar-width: thin;
	}

	pre:focus-visible {
		outline-offset: -5px;
	}

	pre span {
		display: block;
		opacity: 0.42;
		transition: opacity 0.25s;
	}

	pre .on {
		opacity: 1;
	}

	@media (max-width: 860px) {
		.both {
			grid-template-columns: minmax(0, 1fr);
		}

		.source {
			padding: 20px 8px;
			font-size: 13.5px;
			overflow-x: auto;
		}

		.source > * {
			padding-inline: 10px;
		}

		pre {
			height: 280px;
		}
	}
</style>
