<script lang="ts">
	import Change from '$lib/components/Change.svelte';

	/** Where a value is while its owner changes: with a, then with b, and gone once b goes out of scope. */
	const steps = [
		{ line: 'a: string = "fire";', at: 0, text: 'a owns the text.' },
		{
			line: 'b: string = move a;',
			at: 1,
			text: 'Now b does. Using a after this is an error when you compile.'
		},
		{
			line: '}',
			at: 2,
			text: 'b goes out of scope, so the compiler frees the text here. It can’t happen twice.'
		}
	];
	let step = $state(0);
	const now = $derived(steps[step]);
</script>

<div class="owner">
	<div class="names">
		<span class={{ past: step > 0 }}>a</span>
		<span class={{ yet: step < 1, past: step > 1 }}>b</span>
		<b class={{ freed: step === 2 }} style:--at={Math.min(now.at, 1)}>"fire"</b>
	</div>
	<p aria-live="polite"><code>{now.line}</code> <Change text={now.text} block /></p>
	<button class="pill" onclick={() => (step = (step + 1) % steps.length)}
		>{step === 2 ? 'Start over' : 'Next line'}</button
	>
</div>

<style>
	.owner {
		display: grid;
		gap: 20px;
		justify-items: start;
		padding: clamp(20px, 2.2vw, 34px);
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		font-size: 17px;
		line-height: 1.4;
	}

	.names {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
		width: 100%;
	}

	span {
		height: 124px;
		padding: 12px 20px;
		border-radius: 24px;
		background: color-mix(in srgb, var(--box-text) 12%, transparent);
		font: 500 20px var(--code);
		transition: opacity 0.4s;
	}

	.yet {
		opacity: 0.35;
	}

	.past {
		opacity: 0.45;
		text-decoration: line-through;
	}

	b {
		position: absolute;
		left: 0;
		bottom: 14px;
		width: calc(50% - 7px - 28px);
		margin: 0 14px;
		padding: 0.55em 0;
		border-radius: 16px;
		background: var(--amber);
		color: var(--amber-ink);
		font: 500 19px var(--code);
		text-align: center;
		translate: calc(var(--at) * (100% + 42px)) 0;
		transition:
			translate 0.7s var(--spring),
			scale 0.4s,
			opacity 0.4s;
	}

	.freed {
		opacity: 0;
		scale: 0.4;
	}

	p {
		width: 100%;
		min-height: 5.6em;
	}

	code {
		color: var(--lemon);
	}
</style>
