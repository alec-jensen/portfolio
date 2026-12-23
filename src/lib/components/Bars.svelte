<script lang="ts">
	/** A few measurements next to each other, starting from zero. */
	let {
		rows,
		unit,
		note
	}: { rows: { name: string; value: number; mine?: boolean }[]; unit: string; note: string } =
		$props();
	const most = $derived(Math.max(...rows.map((r) => r.value)));
</script>

<figure>
	<dl>
		{#each rows as { name, value, mine } (name)}
			<div class={{ mine }}>
				<dt>{name}</dt>
				<dd><span style:width="{(value / most) * 100}%"></span><b>{value} {unit}</b></dd>
			</div>
		{/each}
	</dl>
	<figcaption>{note}</figcaption>
</figure>

<style>
	figure {
		padding: clamp(20px, 2.2vw, 36px);
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	dl,
	div {
		display: grid;
		gap: 18px;
	}

	div {
		gap: 6px;
	}

	dt {
		font-size: 17px;
		font-weight: 650;
	}

	dd {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 5.2em;
		align-items: center;
		gap: 14px;
		font-size: 17px;
	}

	span {
		height: 26px;
		border-radius: 9px;
		background: color-mix(in srgb, var(--box-text) 38%, transparent);
	}

	.mine span {
		background: var(--lemon);
	}

	b {
		font-weight: 750;
		font-variant-numeric: tabular-nums;
	}

	figcaption {
		margin-top: 20px;
		font-size: 16px;
		line-height: 1.4;
		opacity: 0.8;
	}
</style>
