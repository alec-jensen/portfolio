<script lang="ts">
	import Change from '$lib/components/Change.svelte';
	import { audio, switchSound } from './audio.svelte';

	/** `inline` puts it in the flow of the demo instead of in its corner. */
	let { inline = false }: { inline?: boolean } = $props();
</script>

<button
	class={['sound', { inline }]}
	aria-pressed={audio.on}
	onclick={() => switchSound(!audio.on)}
>
	Sound <Change text={audio.on ? 'on' : 'off'} y={9} />
</button>

<style>
	.sound {
		position: absolute;
		top: 18px;
		left: 18px;
		padding: 11px 17px;
		border: 0;
		border-radius: 99px;
		background: var(--sound-back, var(--box));
		color: var(--box-text);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
		transition:
			color 0.3s,
			background-color 0.3s,
			border-radius 0.6s var(--spring);
	}

	.sound.inline {
		position: static;
		justify-self: start;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
	}

	.sound:hover {
		border-radius: 10px;
	}

	.sound[aria-pressed='true'],
	.sound.inline[aria-pressed='true'] {
		background: var(--cream);
		color: #16252b;
	}
</style>
