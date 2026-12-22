<script lang="ts">
	import type { Snippet } from 'svelte';
	import Panel from './Panel.svelte';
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

<Panel {tone} {id}>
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
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(26px, 3vw, 50px) clamp(30px, 5vw, 88px);
		align-items: start;
	}

	.title {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
	}

	.blob {
		/* Gives way to a long word in the heading instead of sticking out of the card. */
		flex: 0 1 clamp(132px, 15vw, 270px);
		min-width: 84px;
		margin-block: clamp(-20px, -1vw, -6px);
	}

	h2 {
		font-size: clamp(38px, 5.6vw, 104px);
		max-width: 13em;
		min-width: min-content;
	}

	.figure {
		display: grid;
		gap: 14px;
		min-width: 0;
	}

	.wide .text,
	.plain .text {
		grid-column: 1 / -1;
		columns: 2;
		column-gap: clamp(30px, 5vw, 88px);
	}

	.wide .text :global(p),
	.plain .text :global(p) {
		break-inside: avoid;
	}

	/* One paragraph alone would only fill the left half. */
	.wide .text:not(:has(:global(p + p))),
	.plain .text:not(:has(:global(p + p))) {
		columns: 1;
		max-width: 46em;
	}

	.wide .figure {
		grid-column: 1 / -1;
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

	@media (max-width: 860px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}

		.wide .text,
		.plain .text {
			columns: 1;
		}
	}
</style>
