<script lang="ts">
	import { untrack } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { still } from '$lib/motion';

	/** A number that runs to its new value. */
	let {
		value,
		format = (n: number) => String(Math.round(n))
	}: {
		value: number;
		format?: (n: number) => string;
	} = $props();

	const shown = new Tween(
		untrack(() => value),
		{ duration: 420, easing: cubicOut }
	);
	$effect(() => {
		shown.set(value, still() ? { duration: 0 } : undefined);
	});
</script>

<span aria-hidden="true">{format(shown.current)}</span><span class="sr">{format(value)}</span>

<style>
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
