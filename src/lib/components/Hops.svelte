<script lang="ts">
	/** How many phones each kind of message can pass through, as Beacon's protocol sets it. */
	const tiers = [
		{ name: 'Trapped or injured', hops: 10, life: '24 hours' },
		{ name: 'Needs water or medicine', hops: 7, life: '12 hours' },
		{ name: 'Something else', hops: 5, life: '6 hours' },
		{ name: 'I’m safe', hops: 3, life: '3 hours' }
	];
</script>

<ul>
	{#each tiers as { name, hops, life } (name)}
		<li>
			<strong>{name}</strong>
			<div aria-hidden="true">
				{#each { length: 10 }, i}<i class={{ on: i < hops }} style:--i={i}></i>{/each}
			</div>
			<span>{hops} phones, {life}</span>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: grid;
		gap: 26px;
		padding: clamp(22px, 2.4vw, 38px);
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
	}

	li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 10px 16px;
		align-items: baseline;
		font-size: 17px;
		line-height: 1.25;
	}

	strong {
		font-weight: 750;
	}

	span {
		opacity: 0.8;
		font-size: 16px;
	}

	div {
		grid-column: 1 / -1;
		order: 1;
		display: grid;
		grid-template-columns: repeat(10, minmax(0, 1fr));
		gap: clamp(4px, 0.6vw, 9px);
	}

	/* Little phones. */
	i {
		aspect-ratio: 5 / 8;
		max-height: 44px;
		width: 100%;
		max-width: 28px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
	}

	i.on {
		background: var(--lemon);
	}

	@media (prefers-reduced-motion: no-preference) {
		i.on {
			animation: pass 4s calc(var(--i) * 0.16s) infinite;
		}
	}

	@keyframes pass {
		0%,
		12%,
		100% {
			transform: none;
			background: var(--lemon);
		}
		5% {
			transform: translateY(-5px) scale(1.1);
			background: #ff9e7a;
		}
	}
</style>
