<script lang="ts">
	import Code from './Code.svelte';
	import { arrive, follow } from '$lib/motion';

	/** The same thing at each step of its way through something, one at a time. */
	let {
		stages,
		label,
		wide = false
	}: {
		stages: { name: string; text: string; file: string; html: string; answer?: string }[];
		label: string;
		/** What goes in and what comes out next to each other. */
		wide?: boolean;
	} = $props();

	const id = $props.id();
	let at = $state(0);
</script>

<div class="stages">
	<div class="tabs" role="radiogroup" aria-label={label}>
		{#each stages as { name }, i (name)}
			<label class={{ on: at === i, done: i < at }}>
				<input type="radio" name={id} value={i} bind:group={at} />
				{name}
			</label>
		{/each}
	</div>
	<div {@attach follow}>
		<div class={['stage', { wide }]} aria-live="polite">
			{#key at}
				<p in:arrive={{ y: 8 }}>{stages[at].text}</p>
				<div in:arrive={{ y: 14, scale: 0.98 }}>
					<Code label={stages[at].file} html={stages[at].html} />
				</div>
				{#if stages[at].answer !== undefined}
					<div in:arrive={{ y: 14, scale: 0.98, delay: 90 }}>
						<Code label="What the compiler says" html={stages[at].answer ?? ''} />
					</div>
				{/if}
			{/key}
		</div>
	</div>
</div>

<style>
	.stages {
		display: grid;
		gap: 18px;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	label {
		position: relative;
		padding: 0.65em 1.2em;
		border-radius: 99px;
		background: color-mix(in srgb, var(--box) 14%, transparent);
		font-size: 17px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.3s,
			color 0.3s,
			border-radius 0.6s var(--spring);
	}

	label:hover {
		border-radius: 12px;
	}

	/* Everything it has been through already stays marked. */
	label.done {
		background: color-mix(in srgb, var(--box) 32%, transparent);
	}

	label.on {
		background: var(--box);
		color: var(--box-text);
		border-radius: 14px;
	}

	label:has(:focus-visible) {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}

	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.stage {
		display: grid;
		gap: 16px;
		align-content: start;
	}

	.wide {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px var(--gap);
	}

	.wide > div {
		display: grid;
	}

	.wide p {
		grid-column: 1 / -1;
	}

	@media (max-width: 860px) {
		.wide {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	p {
		max-width: 44em;
	}
</style>
