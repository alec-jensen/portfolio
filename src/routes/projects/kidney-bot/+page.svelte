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
		{ name: 'Change', text: 'Somebody saves a setting in the dashboard.' },
		{ name: 'Store', text: 'The API looks up its description and writes the value to MongoDB.' },
		{ name: 'Announce', text: 'It tells the bot which document changed, over a WebSocket.' },
		{ name: 'Forget', text: 'The bot drops its cached copy of that one document.' },
		{ name: 'Apply', text: 'The next event reads the new setting.' }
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
	blob={{ shape: 'circle', tone: 'red', big: ['Good', 'bot'], small: 'for bad bots' }}
	title="kidney bot"
	description="How kidney bot scores new Discord members, spots impostors, lets servers warn each other and builds its own dashboard."
	links={[{ href: 'https://github.com/alec-jensen/kidney-bot', label: 'Source on GitHub' }]}
>
	<p>
		A Discord bot that spots raids and scammers, plays music, and has a dashboard that builds
		itself. It’s a Python bot, a FastAPI service and a React app around one MongoDB.
	</p>
</ProjectHead>

<Topic tone="amber" title="Everyone who joins gets a score" wide>
	<p>
		No single clue proves anything, so the bot adds up dozens of small ones. A new account is a few
		points, a crowd sharing one avatar is a lot, and signs of a real person take points away.
	</p>
	<p>
		This is the real scoring, with the default weights. The function behind it knows nothing about
		Discord or the database: facts go in, and a score comes out with a reason for every point.
	</p>
	{#snippet figure()}
		<Suspect />
	{/snippet}
</Topic>

<Topic tone="sky" title="Names that only look right">
	<p>
		A favourite trick is to copy a moderator’s name with one letter from another alphabet. The two
		look identical on screen, but to a computer they have nothing to do with each other.
	</p>
	<p>
		So the bot compares names the way people see them. It swaps lookalike letters for the plain ones
		and counts how many edits separate the name from each moderator’s. Two or fewer adds 40 points.
	</p>
	{#snippet figure()}
		<Code label="heuristics_engine.py" html={lookalikes} />
	{/snippet}
</Topic>

<Topic
	tone="red"
	title="Servers that warn each other"
	blob={{ shape: 'square', tone: 'lemon', big: ['On', 'guard'], small: 'for 30 minutes' }}
>
	<p>
		Raids rarely stop at one server. Servers can join a network, and when one of them is raided, the
		others lower their alert threshold by 15 points for half an hour. A newcomer who would have
		passed gets a second look.
	</p>
	<p>
		They can also share bans, a watchlist and what they know about an account. Every moderation
		action can be logged to a separate server that only the network’s owner can read.
	</p>
</Topic>

<Topic tone="dark" title="Describe a setting once">
	<p>
		A setting is described in one place: its type, its limits, its help text, and which other
		setting it depends on. The API serves that description, and the dashboard draws the form from
		it.
	</p>
	<p>
		This one becomes a number field from 0 to 604,800 that only appears once auto-delete is on. Most
		new settings need no interface code at all.
	</p>
	{#snippet figure()}
		<Code label="domains/heuristics.py" html={field} />
	{/snippet}
</Topic>

<Topic tone="lemon" title="A change counts at once" wide>
	<p>
		The bot reads settings on nearly every event, so it keeps them in memory. That would normally
		mean waiting for the copy to go stale before a change shows.
	</p>
	<p>Here the API tells the bot exactly what to forget, and leaves the rest of the cache alone.</p>
	{#snippet figure()}
		<Flow steps={update} />
	{/snippet}
</Topic>

<Topic tone="wine" title="No gap between songs">
	<p>
		Turning a link into something playable takes a moment. The bot does it for the next song half a
		minute before the current one ends, and throws the result away if the queue has changed.
	</p>
	<p>
		FFmpeg sets the volume while it encodes, so a running stream can’t be turned down. Changing the
		volume starts a new stream at the exact position of the old one.
	</p>
	{#snippet figure()}
		<Code label="music.py" html={prefetch} />
	{/snippet}
</Topic>
