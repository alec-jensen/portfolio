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
	description="sofar is a self-hosted budgeting app for one person. How it works out who paid you back, undoes by appending, categorizes transactions and answers what-ifs."
	links={[{ href: 'https://github.com/alec-jensen/sofar', label: 'Source on GitHub' }]}
>
	<p>
		A self-hosted budgeting app for one person, built with Go, Postgres and an installable web app
		that works offline. This month is planned with the money that came in last month.
	</p>
</ProjectHead>

<Topic tone="sky" title="It works out who paid me back">
	<p>
		When a friend sends money for dinner, that isn’t income. sofar scores my recent expenses against
		the payment: how many days passed, whether it’s a clean half or third, what the memo says and
		what this person usually pays back.
	</p>
	<p>
		If two expenses fit about equally, it asks. If none fits well, it holds the money and waits. All
		open payments are solved together with the Hungarian algorithm, so one doesn’t grab an expense
		that another fits better.
	</p>
	<p>
		It learns habits from what I confirm. After three in a row, small paybacks link themselves, and
		one rejection puts it back to asking.
	</p>
	{#snippet figure()}
		<Code label="Some of the clues, from features.go" html={clues} />
	{/snippet}
</Topic>

<Topic tone="dark" title="Undo only ever adds" wide>
	<p>
		What the bank sends is stored as it arrived, and my edits sit on top of it. Budget decisions go
		into an event log that is only appended to.
	</p>
	<p>
		Undo writes a new event that reverses an earlier one, and redo reverses the undo. Try it on this
		made-up month, or drag the slider to replay the log part of the way.
	</p>
	<p>
		Since nothing is overwritten, the app can also rebuild a month as it stood on an earlier day,
		using only the decisions I had made by then.
	</p>
	{#snippet figure()}
		<Replay />
		<Code label="Which events an undo cancels, in events.go" html={reversed} />
	{/snippet}
</Topic>

<Topic tone="red" title="One shop can mean two things">
	<p>
		Every transaction waits for review with a category already picked. My own rules win. Behind them
		are a logistic regression and a nearest-neighbour memory, both written in Go, and only my
		answers train them.
	</p>
	<p>
		When I file the same shop two different ways, it looks for what separates them: which account
		paid, or how much. If either splits them cleanly, it writes a rule for each side. If not, it
		asks.
	</p>
	<p>For a shop I’ve never labelled, a guess from either model is capped at 50% confidence.</p>
	{#snippet figure()}
		<Code label="The choice in learn.go, trimmed" html={split} />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="“Can I afford this?” runs the month again"
	blob={{ shape: 'pill', tone: 'wine', big: ['What', 'if'] }}
>
	<p>
		The budget math is one function. It takes last month and this month’s inputs and returns the new
		state, and it reads no database and no clock. Even today’s date is passed in.
	</p>
	<p>
		So a question is a changed copy of the inputs, run again and compared. What if I lose my income,
		get a raise or take on a new bill? The app chains the same function up to two years ahead and
		saves nothing.
	</p>
	{#snippet figure()}
		<Code label="The whole trick, in canafford.go" html={afford} />
	{/snippet}
</Topic>
