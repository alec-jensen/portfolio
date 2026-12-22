<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import Suspect from '$lib/demos/Suspect.svelte';

	const lookalikes = `<b>def</b> _normalize_homoglyphs(s):
    nfkd = unicodedata.normalize(
        <i>'NFKD'</i>, s.lower())
    <b>return</b> <i>''</i>.join(
        _HOMOGLYPHS.get(c, c)
        <b>for</b> c <b>in</b> nfkd)

...
<b>if</b> _levenshtein(
    norm_username,
    _normalize_homoglyphs(staff_name)
) <= t.staff_impersonation_distance:`;

	const field = `FieldDescriptor(
    <i>"auto_delete_seconds"</i>,
    <i>"int"</i>,
    <i>"Auto-delete window (seconds)"</i>,
    <i>"How much message history to
     delete (max 604800 = 7 days)."</i>,
    default=<i>86400</i>,
    min=<i>0</i>,
    max=<i>604800</i>,
    depends_on={
        <i>"field"</i>: <i>"auto_delete_on_ban"</i>,
        <i>"value"</i>: <b>True</b>,
    },
)`;

	const update = [
		{ name: 'Save', text: 'You save a setting in the dashboard.' },
		{ name: 'Store', text: 'The API writes it to MongoDB.' },
		{ name: 'Notify', text: 'It tells the bot what changed over a WebSocket.' },
		{ name: 'Clear', text: 'The bot deletes its cached copy.' },
		{ name: 'Reload', text: 'The next event gets the new setting.' }
	];

	const prefetch = `delay = max(
    <i>0.0</i>, float(duration) - <i>30</i>
) <b>if</b> duration <b>else</b> <i>0.0</i>

...
<b>await</b> asyncio.sleep(delay)
next_track = upcoming[<i>0</i>]
(
    stream_url,
    before_opts,
    resolved_url,
) = <b>await</b> self._fetch_stream(
    next_track.webpage_url
)`;
</script>

<ProjectHead
	blob={{ shape: 'circle', tone: 'red', big: ['Discord'], small: 'bot' }}
	title="kidney bot"
	description="kidney bot is my open source Discord bot. It does moderation and music, and can flag raiders and scammers when they join."
	links={[{ href: 'https://github.com/alec-jensen/kidney-bot', label: 'Source on GitHub' }]}
>
	<p
		>kidney bot is a Discord bot for moderation and music that started as how I learned to code. It
		also scores new members to catch raiders and scammers, and has a web dashboard for changing its
		settings.</p
	>
</ProjectHead>

<Topic tone="amber" title="Scoring new members" wide>
	<p
		>When someone joins, the bot adds points for signs of a raid or scam, such as a new account or
		an avatar shared with other recent members, and subtracts points for signs of a real person.
		This demo runs the same scoring with the default settings, so you can change the details and see
		what gets flagged.</p
	>
	{#snippet figure()}
		<Suspect />
	{/snippet}
</Topic>

<Topic tone="sky" title="Fake moderators">
	<p
		>A common scam is to copy a moderator’s name with one letter swapped for a lookalike from
		another alphabet, which looks identical but doesn’t match in a normal comparison. The bot
		converts lookalikes back to plain letters first, then adds 40 points if the name is within two
		edits of a moderator’s.</p
	>
	{#snippet figure()}
		<Code label="heuristics_engine.py" html={lookalikes} />
	{/snippet}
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

<Topic tone="dark" title="The dashboard">
	<p
		>Each setting is described once in Python with its type, limits, and help text, and the
		dashboard generates the form from that description. This one becomes a number field that only
		appears when auto-delete is turned on.</p
	>
	{#snippet figure()}
		<Code label="domains/heuristics.py" html={field} />
	{/snippet}
</Topic>

<Topic tone="lemon" title="Updating settings" wide>
	<p
		>The bot reads its settings on almost every event, so it caches them in memory. When a setting
		is saved in the dashboard, the API tells the bot which one changed so that only that one is
		reloaded.</p
	>
	{#snippet figure()}
		<Flow steps={update} />
	{/snippet}
</Topic>

<Topic tone="wine" title="Music">
	<p
		>Getting a playable stream from a link takes a moment, so the bot prepares the next song 30
		seconds before the current one ends, which avoids a gap between them.</p
	>
	<p
		>FFmpeg applies the volume while it encodes and can’t change it partway through, so a volume
		change starts a new stream from the current position in the song.</p
	>
	{#snippet figure()}
		<Code label="music.py" html={prefetch} />
	{/snippet}
</Topic>
