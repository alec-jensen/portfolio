<script lang="ts">
	import { arrive, leave } from '$lib/motion';

	/** Text that changes: the old line leaves while the new one arrives in the same place. */
	let { text, y = 12, block = false }: { text: string; y?: number; block?: boolean } = $props();
</script>

<span class={['change', { block }]}>
	{#key text}
		<span class="line" in:arrive={{ y, scale: 1 }} out:leave={{ y: -y, scale: 1 }}>{text}</span>
	{/key}
</span>

<style>
	.change {
		display: inline-grid;
		vertical-align: baseline;
	}

	.block {
		display: grid;
	}

	.line {
		grid-area: 1 / 1;
	}
</style>
