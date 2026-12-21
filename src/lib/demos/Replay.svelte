<script lang="ts">
	import { onMount } from 'svelte';
	import { listen } from './audio.svelte';
	import { Sound } from './sound';
	import SoundButton from './SoundButton.svelte';
	import Change from '$lib/components/Change.svelte';
	import Count from '$lib/components/Count.svelte';
	import { arrive, follow, leave, unfold } from '$lib/motion';

	const sound = new Sound(['pop', 'blip', 'shuffle']);
	let root: HTMLElement;
	onMount(() => listen(sound, root));

	/**
	 * A made-up month, recomputed from its event log on every change. The rules are the parts of sofar's
	 * budget.ComputeMonth and events.reversedSet that these four decisions reach.
	 */
	type Decision =
		| { kind: 'allocate'; to: 'savings' | 'spending'; amount: number }
		| { kind: 'cover'; amount: number }
		| { kind: 'base'; amount: number };
	type Entry = { id: number } & (Decision | { kind: 'undo'; reverses: number });

	const INCOME = 4000;
	const BILLS = 1500;
	const CARRIED_BASE = 2000;
	const SAVED = 1000;
	const SPENT = 2350;
	const LIMIT = 10;

	const start: Entry[] = [
		{ id: 1, kind: 'allocate', to: 'savings', amount: 300 },
		{ id: 2, kind: 'allocate', to: 'spending', amount: 200 },
		{ id: 3, kind: 'cover', amount: 150 },
		{ id: 4, kind: 'base', amount: 2200 }
	];

	let log = $state<Entry[]>([...start]);
	let upTo = $state(start.length);

	const money = (n: number) =>
		`${Math.round(n) < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

	/** An undo only counts if nothing later has reversed it, so read from the newest down. */
	function reversedSet(entries: Entry[]) {
		const reversed = new Set<number>();
		const inForce = new Set<number>();
		for (const e of [...entries].reverse()) {
			if (e.kind === 'undo' && !reversed.has(e.id)) {
				inForce.add(e.id);
				reversed.add(e.reverses);
			}
		}
		return { reversed, inForce };
	}

	function compute(entries: Entry[]) {
		const { reversed } = reversedSet(entries);
		const live = entries.filter((e) => e.kind !== 'undo' && !reversed.has(e.id));

		let base = CARRIED_BASE;
		for (const e of live) if (e.kind === 'base') base = e.amount;
		const pot = Math.max(0, INCOME - BILLS - base);

		const allocations = live.flatMap((e) => (e.kind === 'allocate' ? [{ ...e }] : []));
		let over = allocations.reduce((sum, a) => sum + a.amount, 0) - pot;
		let takenBack = 0;
		for (let i = allocations.length - 1; i >= 0 && over > 0; i--) {
			if (allocations[i].to !== 'savings') continue;
			const cut = Math.min(over, allocations[i].amount);
			allocations[i].amount -= cut;
			over -= cut;
			takenBack += cut;
		}

		let savings = SAVED;
		let pool = base;
		for (const a of allocations) {
			if (a.to === 'savings') savings += a.amount;
			else pool += a.amount;
		}

		const overspent = Math.max(0, SPENT - pool);
		const asked = live.reduce((sum, e) => sum + (e.kind === 'cover' ? e.amount : 0), 0);
		const covered = Math.min(asked, overspent);
		savings -= covered;

		return {
			base,
			pot,
			savings,
			left: pool - SPENT + covered,
			open: overspent - covered,
			takenBack,
			asked,
			covered
		};
	}

	const now = $derived(compute(log.slice(0, upTo)));
	const shown = $derived(reversedSet(log.slice(0, upTo)).reversed);
	const latest = $derived(reversedSet(log));
	const full = $derived(log.length >= LIMIT);

	const notes = $derived(
		[
			`Left to spend: ${money(now.left)}.`,
			now.takenBack &&
				`The pot shrank to ${money(now.pot)}, so ${money(now.takenBack)} comes back out of savings.`,
			now.asked > now.covered &&
				(now.covered
					? `Only ${money(now.covered)} of the cover is needed.`
					: 'Nothing is overspent, so the cover counts for nothing.'),
			now.open && `${money(now.open)} of overspending still needs a decision.`
		].filter(Boolean)
	);

	const rows = $derived<[string, number][]>([
		['This month’s plan', INCOME],
		['Bills', BILLS],
		['Spending base', now.base],
		['Pot', now.pot],
		['Card spending', SPENT],
		['Savings', now.savings]
	]);

	function describe(e: Entry) {
		if (e.kind === 'undo') return `Undo #${e.reverses}`;
		if (e.kind === 'base') return `Set the spending base to ${money(e.amount)}`;
		if (e.kind === 'cover') return `Cover ${money(e.amount)} of overspending from savings`;
		return `Move ${money(e.amount)} from the pot to ${e.to}`;
	}

	/** Never removes anything. Redo is an undo of the undo that is in force. */
	function toggle(id: number) {
		if (full) return;
		const undo = log.find(
			(e) => e.kind === 'undo' && e.reverses === id && latest.inForce.has(e.id)
		);
		log.push({ id: log.length + 1, kind: 'undo', reverses: undo ? undo.id : id });
		upTo = log.length;
		sound.play('pop', 0.5, undo ? 1.2 : 0.8);
	}

	function reset() {
		log = [...start];
		upTo = start.length;
		sound.play('shuffle', 0.4);
	}
</script>

<div class="demo" bind:this={root}>
	<div class="log">
		<p class="label">Event log</p>
		<ol>
			{#each log as e, i (e.id)}
				<li
					class={{ later: i >= upTo, reversed: shown.has(e.id), undo: e.kind === 'undo' }}
					transition:unfold
				>
					<span class="id">#{e.id}</span>
					<span class="what"
						><span class="text">{describe(e)}</span>{#if shown.has(e.id)}<span class="sr"
								>, reversed</span
							>{/if}{#if i >= upTo}<span class="sr">, not replayed yet</span>{/if}</span
					>
					{#if e.kind !== 'undo'}
						<button
							aria-disabled={full}
							aria-label="{latest.reversed.has(e.id) ? 'Redo' : 'Undo'} event {e.id}"
							onclick={() => toggle(e.id)}
							><Change text={latest.reversed.has(e.id) ? 'Redo' : 'Undo'} /></button
						>
					{/if}
				</li>
			{/each}
		</ol>
		<label>
			<span>Replayed {upTo} of {log.length} events</span>
			<input
				type="range"
				min="0"
				max={log.length}
				step="1"
				bind:value={upTo}
				oninput={() => sound.play('blip', 0.2, 0.8 + upTo * 0.08, 0.04)}
			/>
		</label>
		<div class="foot">
			<button class="pill" onclick={reset}>Start over</button>
			<SoundButton inline />
			{#if full}<span in:arrive out:leave>Start over to add more.</span>{/if}
		</div>
	</div>

	<div class="out">
		<p class="label">Left to spend</p>
		<p class={['big', { short: now.left < 0 }]}><Count value={now.left} format={money} /></p>
		<dl>
			{#each rows as [name, value] (name)}
				<div>
					<dt>{name}</dt>
					<dd><Count {value} format={money} /></dd>
				</div>
			{/each}
		</dl>
		<div {@attach follow}>
			<p class="notes" aria-live="polite"><Change text={notes.join(' ')} block /></p>
		</div>
	</div>
</div>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		gap: clamp(26px, 3vw, 52px);
		align-items: start;
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		padding: clamp(20px, 2.6vw, 40px);
	}

	.label {
		font-weight: 600;
		font-size: 16px;
		opacity: 0.75;
		margin-bottom: 14px;
	}

	ol {
		display: grid;
		gap: 8px;
	}

	li {
		display: grid;
		grid-template-columns: 2.2em minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 58px;
		padding: 8px 8px 8px 16px;
		background: color-mix(in srgb, var(--box-text) 10%, transparent);
		border-radius: 18px;
		font-size: 16px;
		line-height: 1.3;
		transition: opacity 0.3s;
	}

	li.undo {
		background: none;
		box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--box-text) 22%, transparent);
	}

	li.later {
		opacity: 0.4;
	}

	/* The line is drawn through, and pulled back out on a redo. */
	.text {
		background: linear-gradient(currentColor, currentColor) 0 55% / 0 2px no-repeat;
		transition:
			background-size 0.4s ease-out,
			opacity 0.3s;
	}

	li.reversed .text {
		background-size: 100% 2px;
		opacity: 0.6;
	}

	.id {
		font-family: var(--code);
		font-size: 14px;
		opacity: 0.7;
	}

	li button {
		min-width: 68px;
		min-height: 42px;
		border-radius: 99px;
		background: var(--cream);
		color: var(--ink);
		font-size: 15px;
		font-weight: 700;
		transition:
			border-radius 0.6s var(--spring),
			opacity 0.3s;
	}

	li button:hover {
		border-radius: 10px;
	}

	button[aria-disabled='true'] {
		opacity: 0.4;
		cursor: default;
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	label {
		display: block;
		margin-top: 20px;
		font-size: 16px;
		font-weight: 600;
	}

	input {
		width: 100%;
		height: 36px;
		margin: 6px 0 0;
		accent-color: var(--lemon);
		cursor: pointer;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px;
		margin-top: 12px;
		font-size: 15px;
	}

	.big {
		font-weight: 850;
		font-stretch: 112%;
		letter-spacing: -0.04em;
		font-size: clamp(56px, 7vw, 120px);
		line-height: 0.95;
		color: var(--lemon);
		transition: color 0.4s;
		margin: 0 0 24px;
	}

	.big.short {
		color: #ff9e7a;
	}

	dl {
		margin: 0;
	}

	dl div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 9px 0;
		border-top: 1px solid color-mix(in srgb, var(--box-text) 18%, transparent);
		font-size: 17px;
	}

	dd {
		font-weight: 750;
		font-variant-numeric: tabular-nums;
	}

	.notes {
		margin-top: 16px;
		min-height: 4.8em;
		font-size: 16px;
		line-height: 1.45;
	}

	@media (max-width: 860px) {
		.demo {
			grid-template-columns: minmax(0, 1fr);
		}

		.out {
			order: -1;
		}
	}
</style>
