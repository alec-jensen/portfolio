<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Two short topics side by side, as tall as each other. Topic.svelte fits itself to the half width. */
	let { children }: { children: Snippet } = $props();
</script>

<div class="pair topics">{@render children()}</div>

<style>
	.topics {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	@media (max-width: 999px) {
		.topics {
			grid-template-columns: minmax(0, 1fr);
		}

		/* One above the other, so there's no neighbour to take width from. See .pair in styles.css. */
		.topics > :global(*) {
			--left: 0px !important;
			--right: 0px !important;
		}
	}
</style>
