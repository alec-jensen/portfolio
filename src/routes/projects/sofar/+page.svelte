<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Replay from '$lib/demos/Replay.svelte';
	import Payback from '$lib/demos/Payback.svelte';
	import { develop } from '$lib/motion';
</script>

<ProjectHead
	blob={badges.sofar}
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

<Topic tone="sky" title="Getting paid back">
	<p
		>A friend paying you back for dinner shouldn’t count as income, so sofar compares each payment
		with recent expenses and scores the possible matches by how many days have passed, whether the
		amount is an even split, and what the memo says.</p
	>
	<p
		>When two expenses score about the same it asks me to pick, and after I confirm the same kind of
		match three times it links them automatically.</p
	>
	<p
		>Matching payments one at a time can go wrong, because the first one can take an expense that
		was the only good match for another. sofar uses the Hungarian algorithm instead, which looks at
		all of them at once and finds the best set of matches.</p
	>
	{#snippet figure()}
		<Payback />
	{/snippet}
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

<Topic tone="red" title="Categories">
	<p
		>Sorting every transaction by hand takes time, so each one arrives with a suggested category and
		the reason for it. The suggestion comes from my own rules first, and then from a logistic
		regression and a nearest neighbor model I wrote in Go that train only on my own answers.</p
	>
	<p
		>They look at parts of the store’s name, the account, the day, and how the amount compares to
		what I usually spend there. A store I’ve never sorted before can’t get more than 50% confidence
		from them, and nothing is saved until I confirm it.</p
	>
	<p
		>When the same store ends up in two categories, sofar checks whether the account or the amount
		explains the difference and writes a separate rule for each if it does.</p
	>
	{#snippet figure()}
		<img
			src="/images/sofar-review.webp"
			{@attach develop}
			alt="sofar’s review screen with a made-up $42.03 purchase at Target. It suggests groceries, because 3 of 5 similar purchases were, and notes that this merchant varies."
			width="944"
			height="1270"
			loading="lazy"
		/>
	{/snippet}
</Topic>

<TopicPair>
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

	<Topic
		tone="wine"
		title="Keeping it private"
		blob={{ shape: 'square', tone: 'sky', big: ['Read', 'only'], small: 'bank access' }}
	>
		<p
			>A budget has to see everything I spend, so sofar runs on my own server. It gets transactions
			through SimpleFIN, which can read them but can’t move any money.</p
		>
		<p
			>It supports passkeys, and backups are encrypted with a passphrase before they’re saved
			anywhere. Nobody can open a backup without it, including me, so losing the passphrase means
			losing the backup.</p
		>
	</Topic>
</TopicPair>

<style>
	img {
		display: block;
		justify-self: center;
		width: min(100%, 400px);
		height: auto;
		border-radius: 28px;
	}
</style>
