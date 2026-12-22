<script lang="ts">
	/** A left-to-right pipeline. Something keeps travelling through it, and every step squares off as it passes. */
	let { steps }: { steps: { name: string; text: string }[] } = $props();
</script>

<ol class="steps" style:--n={steps.length}>
	{#each steps as { name, text }, i (name)}
		<li class={{ round: i % 2 === 1 }} style:--i={i}>
			<strong>{name}</strong>
			<span>{text}</span>
		</li>
	{/each}
</ol>

<style>
	ol {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		gap: 0;
	}

	li {
		position: relative;
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		padding: 26px 24px 28px;
		min-height: 184px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-right: 14px;
		transition: border-radius 0.6s var(--spring);
	}

	li.round {
		border-radius: 90px 90px var(--radius-in) var(--radius-in);
		padding-top: 54px;
	}

	li:last-child {
		margin-right: 0;
	}

	li:hover {
		border-radius: 14px;
	}

	/* The joint between two steps. */
	li:not(:last-child)::after {
		content: '';
		position: absolute;
		right: -15px;
		top: 50%;
		width: 16px;
		height: 22px;
		margin-top: -11px;
		background: var(--box);
	}

	@media (prefers-reduced-motion: no-preference) {
		ol {
			--lap: calc(var(--n) * 0.75s + 1.6s);
		}

		li {
			animation: arrive var(--lap) calc(var(--i) * 0.75s) infinite;
		}

		li:not(:last-child)::after {
			animation: pass var(--lap) calc(var(--i) * 0.75s + 0.5s) infinite;
		}

		ol:hover li,
		ol:hover li::after {
			animation-play-state: paused;
		}
	}

	@keyframes arrive {
		0%,
		14%,
		100% {
			transform: none;
		}
		5% {
			transform: translateY(-7px) scale(1.035);
			border-radius: 14px;
		}
	}

	@keyframes pass {
		0%,
		9%,
		100% {
			background: var(--box);
			transform: none;
		}
		3% {
			background: var(--box-text);
			transform: scale(1.5, 1.7);
		}
	}

	strong {
		font-weight: 750;
		font-stretch: 106%;
		font-size: clamp(21px, 1.35vw, 26px);
		line-height: 1.12;
		letter-spacing: -0.015em;
		overflow-wrap: anywhere;
	}

	span {
		font-size: clamp(15.5px, 1vw, 19px);
		line-height: 1.42;
		opacity: 0.86;
	}

	@media (max-width: 1000px) {
		ol {
			grid-template-columns: 1fr;
			gap: 14px;
		}

		li,
		li.round {
			min-height: 0;
			margin-right: 0;
			padding: 22px 24px;
			border-radius: var(--radius-in);
			gap: 4px;
		}

		li:not(:last-child)::after {
			right: auto;
			left: 40px;
			top: auto;
			bottom: -15px;
			margin: 0;
			width: 22px;
			height: 16px;
		}
	}
</style>
