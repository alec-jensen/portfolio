<script lang="ts">
	/**
	 * Why sofar matches every open payment at once. The scores are made up, but the rule is the real one: taken in
	 * turn, the first payment takes its favorite, and the second is left with something it doesn't fit.
	 */
	const expenses = [
		{ name: 'Pizza', total: '$40', note: 'Friday' },
		{ name: 'Movie tickets', total: '$60', note: 'Saturday' }
	];
	const payments = [
		{ who: 'Maya', amount: '$20', memo: 'thanks!', scores: [90, 85] },
		{ who: 'Sam', amount: '$20', memo: 'pizza', scores: [80, 10] }
	];
	/** The column each payment lands in. The third is for the ones without a match. */
	const results = {
		turns: {
			spots: [0, 2],
			text: 'Maya’s payment takes the pizza because it fits slightly better, which leaves nothing for Sam’s.'
		},
		together: {
			spots: [1, 0],
			text: 'Maya’s payment fits the tickets almost as well, so moving it there gives both of them a match.'
		}
	};

	let way = $state<keyof typeof results>('turns');
	const now = $derived(results[way]);
</script>

<div class="demo">
	<div class="ways" role="radiogroup" aria-label="How to match the payments">
		<label><input type="radio" value="turns" bind:group={way} />One at a time</label>
		<label><input type="radio" value="together" bind:group={way} />All together</label>
	</div>
	<div class="table">
		{#each expenses as { name, total, note }, i (name)}
			<div class="receipt" style:grid-column={i + 1}>
				<strong>{name}</strong>
				<span>{note}</span>
				<b>{total}</b>
			</div>
		{/each}
		<div class="receipt none"><strong>No match</strong></div>
		{#each payments as { who, amount, memo, scores }, i (who)}
			<div class={['payment', { lost: now.spots[i] === 2 }]} style:--at={now.spots[i]}>
				<strong>{who}, {amount}</strong>
				<span>“{memo}”</span>
				<em>{now.spots[i] === 2 ? 'Asks me' : `${scores[now.spots[i]]}% fit`}</em>
			</div>
		{/each}
	</div>
	<p aria-live="polite">{now.text}</p>
</div>

<style>
	.demo {
		--space: clamp(8px, 1vw, 14px);
		display: grid;
		gap: 26px;
		align-content: center;
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		padding: clamp(18px, 2.2vw, 34px);
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	label {
		position: relative;
		padding: 0.6em 1.1em;
		border-radius: 99px;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
		font-size: 16px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.3s,
			color 0.3s,
			border-radius 0.6s var(--spring);
	}

	label:hover,
	label:has(:checked) {
		border-radius: 12px;
	}

	label:has(:checked) {
		background: var(--cream);
		color: var(--ink);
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

	.table {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 var(--space);
	}

	/* A receipt with a torn edge, and the payment that covers part of it tucked in underneath. */
	.receipt {
		grid-row: 1;
		display: grid;
		align-content: start;
		gap: 4px;
		min-height: 150px;
		padding: 18px clamp(10px, 1.2vw, 18px) 40px;
		background: var(--cream);
		color: var(--ink);
		border-radius: 14px 14px 0 0;
		font-size: 15px;
		line-height: 1.25;
		mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / 16px
			100% repeat-x;
	}

	.receipt b {
		font-size: clamp(22px, 2vw, 32px);
		font-weight: 850;
		letter-spacing: -0.03em;
	}

	.receipt.none {
		grid-column: 3;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
		color: inherit;
	}

	.payment {
		grid-area: 2 / 1;
		z-index: 1;
		display: grid;
		gap: 2px;
		margin-top: -22px;
		padding: 14px clamp(10px, 1.1vw, 16px);
		border-radius: 18px;
		background: var(--lemon);
		color: var(--lemon-ink);
		font-size: 15px;
		line-height: 1.25;
		translate: calc(var(--at) * (100% + var(--space))) 0;
		transition:
			translate 0.7s var(--spring),
			background 0.3s,
			color 0.3s;
	}

	.payment.lost {
		background: #ff9e7a;
		color: #2a0d09;
	}

	strong {
		font-weight: 750;
	}

	em {
		font-style: normal;
		font-weight: 650;
	}

	p {
		min-height: 4.2em;
		font-size: 17px;
		line-height: 1.4;
	}

	@media (max-width: 560px) {
		.receipt,
		.payment {
			font-size: 13.5px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.payment {
			transition: none;
		}
	}
</style>
