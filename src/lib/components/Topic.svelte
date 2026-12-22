<script lang="ts">
	import type { Snippet } from 'svelte';
	import Panel from './Panel.svelte';
	import { slug } from '$lib/slug';
	import Blob, { type BlobProps } from './Blob.svelte';

	/** One part of a project page: a heading, some text, and something to look at. */
	let {
		tone,
		title,
		blob,
		id,
		wide = false,
		children,
		figure
	}: {
		tone: 'sky' | 'red' | 'amber' | 'wine' | 'lemon' | 'dark';
		title: string;
		blob?: BlobProps;
		id?: string;
		/** Put the figure under the text at full width instead of beside it. */
		wide?: boolean;
		children: Snippet;
		figure?: Snippet;
	} = $props();
</script>

<Panel {tone} id={id ?? slug(title)}>
	<div class="grid" class:wide class:plain={!figure}>
		<div class="title">
			<h2>{title}</h2>
			{#if blob}<div class="blob"><Blob {...blob} /></div>{/if}
		</div>
		<div class="text">{@render children()}</div>
		{#if figure}<div class="figure">{@render figure()}</div>{/if}
	</div>
</Panel>

<style>
	/* On a wide screen the text is always in the second column, or under the heading if a figure is there instead. */
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 26px;
		align-items: start;
	}

	.title {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
	}

	.blob {
		/* Gives way to a long word in the heading instead of sticking out of the card. */
		flex: 0 1 clamp(120px, 10.5vw, 200px);
		min-width: 84px;
		margin-block: clamp(-20px, -1vw, -6px);
	}

	h2 {
		/* Wraps before the shape has to shrink. */
		flex: 1 1 0;
		min-width: min-content;
	}

	.figure {
		display: grid;
		gap: 14px;
		min-width: 0;
	}

	@media (min-width: 1000px) {
		.grid {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			column-gap: clamp(30px, 5vw, 88px);
		}

		.wide {
			row-gap: clamp(30px, 3.4vw, 56px);
		}

		.wide .figure {
			grid-column: 1 / -1;
		}

		.grid:not(.plain, .wide) {
			grid-template-rows: auto 1fr;
		}

		.grid:not(.plain, .wide) .text {
			grid-column: 1;
		}

		.grid:not(.plain, .wide) .figure {
			grid-area: 1 / 2 / span 2;
			height: 100%;
		}

		.figure :global(pre) {
			font-size: clamp(15px, 1.05vw, 20px);
		}

		/* Half of the width: everything goes in one column. */
		:global(.topics) .grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 360px) {
		.title {
			display: block;
		}

		.blob {
			width: 130px;
			margin: 14px 0 0 auto;
		}
	}
</style>
