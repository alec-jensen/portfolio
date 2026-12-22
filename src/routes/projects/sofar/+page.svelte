<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Code from '$lib/components/Code.svelte';
	import Replay from '$lib/demos/Replay.svelte';

	const clues = `<u>// added up, then squashed to 0..1</u>
Receivable: <i>4</i>   <u>// what they owe me</u>
Merchant:   <i>3</i>   <u>// same merchant</u>
Clean:      <i>1.6</i> <u>// a half, a third</u>
Memo:       <i>1.5</i>
Share:      <i>1.5</i> <u>// their usual cut</u>
Food:       <i>1.2</i>
LagNear:    <i>1.0</i> <u>// within 3 days</u>
...
TooEarly:  <i>-3</i>
Bias:      <i>-2.2</i>`;

	const reversed = `<u>// sorted by id, highest first</u>
<b>for</b> _, r := <b>range</b> rs {
    <b>if</b> !reversed[r.id] {
        inForceUndo[r.id] = <i>true</i>
        reversed[r.target] = <i>true</i>
    }
}`;

	const split = `<b>if</b> parts, ok := separateByAccount(
    labels); ok {
    <u>// a rule per account</u>
} <b>else if</b> bands, ok :=
    separateByAmount(labels); ok {
    <u>// a rule per range of amounts</u>
} <b>else</b> {
    <u>// ask me</u>
}`;

	const afford = `s.Recompute.Preview(ctx, ym,
  <b>func</b>(mi *budget.MonthInputs) {
    <u>// a copy, plus the purchase</u>
    mi.Outflows = append(
     append([]budget.Outflow(<b>nil</b>),
      mi.Outflows...),
     budget.Outflow{
      ID:     <i>"can-afford"</i>,
      Amount: money.Cents(amount),
     })
  })`;
</script>

<ProjectHead
	blob={{ shape: 'circle', tone: 'amber', big: ['Last', 'month'], small: 'pays for this one' }}
	title="sofar"
	description="sofar is a self-hosted budgeting app I made for myself, in Go, Postgres and React."
	links={[{ href: 'https://github.com/alec-jensen/sofar', label: 'Source on GitHub' }]}
>
	<p
		>sofar is a self-hosted budgeting app I built for my own finances around one rule, which is that
		each month is planned with the money that came in the month before. The backend is Go and
		Postgres, and the web app works offline.</p
	>
</ProjectHead>

<Topic tone="sky" title="Getting paid back">
	<p
		>A friend paying you back for dinner shouldn’t count as income, so sofar compares each payment
		with recent expenses and scores the possible matches by how many days have passed, whether the
		amount is an even split, and what the memo says.</p
	>
	<p
		>When two expenses score about the same it asks me to pick, and after I confirm the same kind of
		match three times it links them automatically. All open payments are matched together using the
		Hungarian algorithm, so one payment can’t claim an expense that fits another one better.</p
	>
	{#snippet figure()}
		<Code label="Some of the weights, from features.go" html={clues} />
	{/snippet}
</Topic>

<Topic tone="dark" title="Undo" wide>
	<p
		>Every budget decision is stored as an event that never gets edited or deleted, which means undo
		is another event that reverses the original, and redo reverses the undo. You can try it with the
		made-up month below, where the slider replays the log up to any point.</p
	>
	{#snippet figure()}
		<Replay />
		<Code label="Which events an undo cancels, in events.go" html={reversed} />
	{/snippet}
</Topic>

<Topic tone="red" title="Categories">
	<p
		>Each transaction arrives with a suggested category that comes from my own rules first, and then
		from a logistic regression and a nearest neighbor model I wrote in Go that train only on my own
		answers.</p
	>
	<p
		>When the same store ends up in two categories, sofar checks whether the account or the amount
		explains the difference and writes a separate rule for each if it does.</p
	>
	{#snippet figure()}
		<Code label="learn.go, trimmed" html={split} />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="Can I afford this?"
	blob={{ shape: 'pill', tone: 'wine', big: ['What', 'if'] }}
>
	<p
		>Because all of the budget math is in a single function that never touches the database, sofar
		can answer this by copying the month, adding the purchase, and running it again. The same
		approach works for a raise, a lost income, or a new bill, projected up to two years ahead.</p
	>
	{#snippet figure()}
		<Code label="canafford.go" html={afford} />
	{/snippet}
</Topic>
