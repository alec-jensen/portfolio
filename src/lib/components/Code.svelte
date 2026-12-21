<script lang="ts">
	/** A block of code or terminal output. `html` may contain <b>, <i> and <u> for highlighting. */
	let { html, label }: { html: string; label?: string } = $props();
</script>

<figure>
	{#if label}<figcaption>{label}</figcaption>{/if}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre tabindex="0"><code>{@html html}</code></pre>
</figure>

<style>
	figure {
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		overflow: hidden;
		min-width: 0;
	}

	figcaption {
		padding: 22px 30px 0;
		font-weight: 600;
		font-size: 16px;
		opacity: 0.75;
	}

	pre {
		padding: 24px 30px 28px;
		overflow-x: auto;
		font-size: 15px;
		line-height: 1.7;
	}

	pre:focus-visible {
		outline-offset: -6px;
		border-radius: var(--radius-in);
	}

	pre :global(b) {
		font-weight: 400;
		color: #ff9e7a;
	}

	pre :global(i) {
		font-style: normal;
		color: var(--lemon);
	}

	pre :global(u) {
		text-decoration: none;
		color: var(--sky);
	}

	@media (max-width: 620px) {
		pre {
			font-size: 13px;
			padding: 20px 20px 22px;
		}

		figcaption {
			padding: 18px 20px 0;
		}
	}
</style>
