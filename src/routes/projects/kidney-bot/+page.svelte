<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Suspect from '$lib/demos/Suspect.svelte';

	const update = [
		{ name: 'Save', text: 'You save a setting in the dashboard.' },
		{ name: 'Store', text: 'The API writes it to MongoDB.' },
		{ name: 'Notify', text: 'It tells the bot what changed over a WebSocket.' },
		{ name: 'Clear', text: 'The bot deletes its cached copy.' },
		{ name: 'Reload', text: 'The next event gets the new setting.' }
	];
</script>

<ProjectHead
	blob={badges['kidney-bot']}
	title="kidney bot"
	description="kidney bot is my open source Discord bot. It does moderation and music, and can flag raiders and scammers when they join."
	links={[
		{
			href: 'https://github.com/alec-jensen/kidney-bot/tree/feature/dashboard-and-heuristics',
			label: 'Source on GitHub'
		}
	]}
>
	<p>kidney bot is a Discord bot for moderation and music that started as how I learned to code.</p>
	<p
		>It also scores new members to catch raiders and scammers, and has a web dashboard for changing
		its settings.</p
	>
</ProjectHead>

<Topic tone="amber" title="Scoring new members" wide>
	<p
		>Moderators can’t look into everyone who joins, so the bot does a first check for them. It adds
		points for signs of a raid or scam, such as a new account or an avatar shared with other recent
		members, and subtracts points for signs of a real person. This demo runs the same scoring with
		the default settings, so you can change the details and see what gets flagged.</p
	>
	{#snippet figure()}
		<Suspect />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="When it’s wrong"
	blob={{ shape: 'circle', tone: 'wine', big: ['36'], small: 'of the 40 to alert' }}
>
	<p
		>Real people make new accounts too, so a new profile can’t trigger anything by itself. An
		account made in the last hour with the default avatar and no display name gets 36 points, and it
		takes 40 to alert the moderators.</p
	>
	<p
		>An alert is also all that happens by default. Muting, kicking, and banning stay off until a
		server turns them on and picks its own scores, because the points are a hint for a person and
		not a verdict.</p
	>
</Topic>

<TopicPair>
	<Topic
		tone="sky"
		title="Fake moderators"
		blob={{ shape: 'drop', tone: 'wine', big: ['Look', 'alike'], small: 'names' }}
	>
		<p
			>A common scam is to copy a moderator’s name with one letter swapped for a lookalike from
			another alphabet, which looks identical but doesn’t match in a normal comparison. The bot
			converts lookalikes back to plain letters first, then adds 40 points if the name is within two
			edits of a moderator’s.</p
		>
	</Topic>

	<Topic
		tone="red"
		title="Linked servers"
		blob={{ shape: 'square', tone: 'lemon', big: ['Raid'], small: 'next door' }}
	>
		<p
			>Raids often hit several servers in a row, so servers can join a network where a raid on one
			lowers the alert threshold on the others for half an hour. Linked servers can also share bans
			and a watchlist.</p
		>
	</Topic>
</TopicPair>

<Topic
	tone="dark"
	title="The dashboard"
	blob={{ shape: 'square', tone: 'sky', big: ['Python'], small: 'to forms' }}
>
	<p
		>I didn’t want to write a separate form for every setting, so each one is described once in
		Python with its type, limits, and help text, and the dashboard generates the form from that. For
		example, the setting for how much message history to delete becomes a number field that only
		appears when auto-delete is turned on.</p
	>
</Topic>

<Topic tone="amber" title="Updating settings" wide>
	<p
		>The bot reads its settings on almost every event, so it caches them in memory. When a setting
		is saved in the dashboard, the API tells the bot which one changed so that only that one is
		reloaded.</p
	>
	{#snippet figure()}
		<Flow steps={update} />
	{/snippet}
</Topic>

<Topic
	tone="wine"
	title="Music"
	blob={{ shape: 'circle', tone: 'amber', big: ['Next', 'song'], small: 'ready early' }}
>
	<p
		>Getting a playable stream from a link takes a moment, so the bot prepares the next song 30
		seconds before the current one ends, which avoids a gap between them.</p
	>
	<p
		>FFmpeg applies the volume while it encodes and can’t change it partway through, so a volume
		change starts a new stream from the current position in the song.</p
	>
</Topic>

<style>
	/* "moderators" is long enough to push the shape off a phone screen at the usual size. */
	@media (max-width: 480px) {
		:global(#fake-moderators h2) {
			font-size: 8.4vw;
		}
	}
</style>
