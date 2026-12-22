<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Replay from '$lib/demos/Replay.svelte';
</script>

<ProjectHead
	blob={{ shape: 'circle', tone: 'amber', big: ['Last', 'month'], small: 'pays for this one' }}
	title="sofar"
	description="sofar is a self-hosted budgeting app I made for myself, in Go, Postgres and React."
	links={[{ href: 'https://github.com/alec-jensen/sofar', label: 'Source on GitHub' }]}
>
	<p
		>sofar is a self-hosted budgeting app I built for my own finances. It plans each month with the
		money that came in the month before, so I’m only ever budgeting money I already have.</p
	>
	<p>The backend is Go and Postgres, and the web app works offline.</p>
</ProjectHead>

<Topic
	tone="sky"
	title="Getting paid back"
	blob={{ shape: 'leaf', tone: 'lemon', big: ['Auto', 'match'] }}
>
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
</Topic>

<Topic tone="dark" title="Undo" wide>
	<p
		>Plans change during the month, so every budget decision can be taken back. Each one is stored
		as an event that never gets edited or deleted, which means undo is another event that reverses
		the original, and redo reverses the undo. You can try it with the made-up month below, where the
		slider replays the log up to any point.</p
	>
	{#snippet figure()}
		<Replay />
	{/snippet}
</Topic>

<TopicPair>
	<Topic
		tone="red"
		title="Categories"
		blob={{ shape: 'square', tone: 'cream', big: ['My', 'rules'] }}
	>
		<p
			>Sorting every transaction by hand takes time, so each one arrives with a suggested category.
			The suggestion comes from my own rules first, and then from a logistic regression and a
			nearest neighbor model I wrote in Go that train only on my own answers.</p
		>
		<p
			>When the same store ends up in two categories, sofar checks whether the account or the amount
			explains the difference and writes a separate rule for each if it does.</p
		>
	</Topic>

	<Topic
		tone="lemon"
		title="Can I afford this?"
		blob={{ shape: 'pill', tone: 'wine', big: ['What', 'if'] }}
	>
		<p
			>sofar can answer this before I buy something, by copying the month, adding the purchase, and
			running the numbers again. That works because all of the budget math is in a single function
			that never touches the database, and it works the same way for a raise, a lost income, or a
			new bill, projected up to two years ahead.</p
		>
	</Topic>
</TopicPair>
