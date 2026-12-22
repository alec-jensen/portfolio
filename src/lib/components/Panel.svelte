<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		tone,
		id,
		children
	}: {
		tone: 'sky' | 'red' | 'amber' | 'wine' | 'lemon' | 'dark';
		id?: string;
		children: Snippet;
	} = $props();
</script>

<section class={tone} {id}>
	{@render children()}
</section>

<style>
	section {
		border-radius: var(--radius);
		font-size: var(--text);
		/* A neighbour that is pointed at can take a little of the width. See .pair in styles.css. */
		padding: var(--pad) calc(var(--pad) + var(--right, 0px)) var(--pad)
			calc(var(--pad) + var(--left, 0px));
		transition:
			padding 0.6s var(--spring),
			margin 0.6s var(--spring);
		margin-top: var(--gap);
		min-width: 0;
	}

	.sky {
		background: var(--sky);
		color: var(--sky-ink);
		--box: var(--sky-ink);
		--box-text: #dff3fa;
	}

	.red {
		background: var(--red);
		color: #fff4e6;
		--box: var(--red-deep);
		--box-text: var(--cream);
	}

	.amber {
		background: var(--amber);
		color: var(--amber-ink);
		--box: var(--amber-ink);
		--box-text: #ffe9bf;
	}

	.wine {
		background: var(--wine);
		color: var(--cream);
		--box: #2f0c0d;
		--box-text: var(--cream);
	}

	.lemon {
		background: var(--lemon);
		color: var(--lemon-ink);
		--box: var(--lemon-ink);
		--box-text: #f6f1c0;
	}

	.dark {
		background: var(--ink-2);
		--box: #120c0a;
		--box-text: var(--cream);
	}
</style>
