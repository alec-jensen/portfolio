<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import Mesh from '$lib/demos/Mesh.svelte';
	import Simon from '$lib/demos/Simon.svelte';

	const relay = [
		{ name: 'SOS', text: 'Encrypted for the server and signed by the phone that sent it.' },
		{ name: 'Relay', text: 'Phones nearby check the signature, store it and pass it on.' },
		{ name: 'Gateway', text: 'The first phone with signal uploads everything it holds.' },
		{ name: 'Triage', text: 'Fixed rules score it at once. A language model refines it.' },
		{ name: 'Dispatch', text: 'An agent proposes a responder. A person approves.' }
	];

	const envelope = `{
  <i>"kind"</i>: <i>"sos"</i>,
  <i>"tier"</i>: <i>"critical"</i>,
  <i>"max_hops"</i>: <i>10</i>,
  <i>"routing"</i>: {
    <i>"category"</i>: <i>"trapped"</i>,
    <i>"approx"</i>: { ...,
      <i>"radius_m"</i>: <i>1000</i> }
  },
  <i>"payload"</i>: <i>"&lt;encrypted>"</i>,
  <i>"signature"</i>: <i>"..."</i>
}`;

	const rules = `<b>drop</b> if already seen
<b>drop</b> if malformed or expired
<b>drop</b> if the signature is bad
<b>drop</b> if hop_count > max_hops
store
<b>if</b> online: upload
<b>else</b>: send to every peer
      except the sender`;

	const distress = `<b>const</b> crowded =
  i.neighborsActive >= i.neighborK;
<u>// a dying battery explains silence</u>
<b>const</b> distress =
  i.hasOpenSos ||
  (crowded && !lowBattery);`;

	const score = `<b>const</b> delta = Math.max(<i>-15</i>,
  Math.min(<i>15</i>,
   Math.round(llm.urgency_delta)));
<b>const</b> score = clamp(Math.max(
  rules.floor,
  rules.score + delta));`;

	const refresh = `<b>async function</b> handleRefresh() {
  <b>if</b> (!(<b>await</b> verifyOTP()))
    <b>return</b>;
  <b>await</b> navigateTo(
    currentWorkingDir);
}`;
</script>

<ProjectHead
	blob={{
		shape: 'drop',
		tone: 'lemon',
		big: ['Simon', 'says'],
		small: '3FA File Explorer',
		href: '#3fa'
	}}
	title="Hackathons"
	description="Hackathon projects by Alec Jensen: Beacon, a disaster-response mesh network from HackUTD 2026, chorus from HackMHS7, a very secure file explorer, and NoteAI from HackMHS."
	links={[{ href: 'https://devpost.com/alec-jensen', label: 'Devpost' }]}
>
	<p>Weekend projects, newest first.</p>
</ProjectHead>

<Topic tone="sky" title="Beacon" id="beacon" wide>
	<p>
		<a href="https://github.com/derricvarghese/HackUTD-2026">HackUTD 2026</a>, built with a team.
		When a disaster takes out cell service, Beacon lets phones pass SOS messages to each other over
		Bluetooth until one of them reaches the internet.
	</p>
	<p>
		I wrote most of the code: the protocol, the server, and much of the Android app, the iOS app and
		the responder dashboard.
	</p>
	<p>
		<a href="https://github.com/derricvarghese/HackUTD-2026">Beacon on GitHub</a>
	</p>
	{#snippet figure()}
		<Mesh />
		<Flow steps={relay} />
	{/snippet}
</Topic>

<Topic tone="amber" title="Messages through strangers’ phones">
	<p>
		A relay can’t read what it carries. The contents are encrypted with a new key for every message,
		and only the server can open them. All a relay sees is a category and a location rounded to
		about a kilometre.
	</p>
	<p>
		It can check the sender’s signature, though, so an altered message dies at the first honest
		phone. Critical messages get ten hops. A heartbeat gets two.
	</p>
	<p>
		The answer comes back the same way. The server signs a receipt, phones pass it along, and the
		sender’s screen says it reached responders only if that signature checks out.
	</p>
	{#snippet figure()}
		<Code label="What a relay can see, trimmed" html={envelope} />
		<Code label="What a relay does" html={rules} />
	{/snippet}
</Topic>

<Topic
	tone="wine"
	title="Silence is a signal"
	blob={{ shape: 'dome', tone: 'amber', big: ['Shh'], small: 'something’s wrong' }}
>
	<p>
		During a disaster every phone sends a small automatic heartbeat. If one goes quiet while its
		neighbours are still reporting, it’s flagged as possible distress, even if nobody pressed
		anything.
	</p>
	<p>
		A battery that was at 3% explains itself, so those are ranked lower. Someone who has asked for
		help and stops answering check-ins moves up the queue, never down.
	</p>
	<p>
		Places can go quiet too. The server splits the map into squares and flags one that has stopped
		reporting while the squares around it carry on.
	</p>
	{#snippet figure()}
		<Code label="From silence.ts" html={distress} />
	{/snippet}
</Topic>

<Topic
	tone="dark"
	title="AI that can’t send anyone"
	blob={{ shape: 'circle', tone: 'red', big: ['±15'], small: 'points, at most' }}
>
	<p>
		Plain rules score a case the moment it arrives and set a floor under it: an injury can’t drop
		below 80. A language model then reads the note and can move the score by 15 points at most,
		never under the floor.
	</p>
	<p>
		A second agent checks weather alerts, river gauges, flood zones and travel times, then proposes
		a responder. Its tools only read, and it can only name a responder that one of them returned. A
		person approves or rejects, and can see every step it took.
	</p>
	<p>
		The note was written by a stranger, so the agent is told to treat it as data, never as
		instructions. If the model goes down, the rules still stand and the queue keeps moving.
	</p>
	{#snippet figure()}
		<Code label="The limit on the model, in rules.ts" html={score} />
	{/snippet}
</Topic>

<Topic tone="lemon" title="chorus" id="chorus">
	<p>
		HackMHS7, 2025, with a team. It tries to spot a stuck teammate from their webcam, their commits
		and the team’s Slack. Each person is compared with their own last report, so a naturally serious
		face isn’t read as a crisis.
	</p>
	<p>The readme says it is “not intended nor is it practical to actually use this”.</p>
	<p><a href="https://github.com/alec-jensen/hackathon7">chorus on GitHub</a></p>
	{#snippet figure()}
		<Flow
			steps={[
				{ name: 'Watch', text: 'Find a face, track it, average the emotions.' },
				{ name: 'Read', text: 'Commits and Slack for the same window.' },
				{ name: 'Judge', text: 'Gemini writes a mood report.' }
			]}
		/>
	{/snippet}
</Topic>

<Topic tone="red" title="3FA File Explorer" id="3fa">
	<p>
		Hack Club Scrapyard, 2025, with a team. The world’s most secure file explorer. Opening a folder,
		renaming a file, even pressing refresh asks for a password, a one-time code and a hardware
		CAPTCHA.
	</p>
	<p>The CAPTCHA is a separate device that makes you win a game of Simon. So does this one.</p>
	<p>
		<a href="https://github.com/alec-jensen/hackclub-scrapyard">3FA File Explorer on GitHub</a>
	</p>
	{#snippet figure()}
		<Simon />
		<Code label="The refresh button" html={refresh} />
	{/snippet}
</Topic>

<Topic
	tone="amber"
	title="NoteAI"
	id="noteai"
	blob={{ shape: 'square', tone: 'wine', big: ['4th'], small: 'HackMHS, 2023' }}
>
	<p>
		HackMHS, 2023, with a team of three. An editor for your notes that writes practice questions
		from them, then marks your typed answers and explains what you missed.
	</p>
	<p>I wrote the backend: a FastAPI service that asks GPT-3.5 Turbo for both.</p>
	<p><a href="https://github.com/alec-jensen/NoteAI">NoteAI on GitHub</a></p>
</Topic>
