<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import Beacon from '$lib/demos/Beacon.svelte';
	import Simon from '$lib/demos/Simon.svelte';

	const relay = [
		{ name: 'SOS', text: 'Your phone encrypts and signs the message.' },
		{ name: 'Relay', text: 'Nearby phones check the signature and pass it on.' },
		{ name: 'Gateway', text: 'The first phone with signal uploads everything it has.' },
		{ name: 'Triage', text: 'The server scores it, and a language model can adjust the score.' },
		{ name: 'Dispatch', text: 'An agent suggests who to send and a person approves it.' }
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
	description="Things I've made at hackathons: Beacon, chorus, 3FA File Explorer and NoteAI."
	links={[{ href: 'https://devpost.com/alec-jensen', label: 'Devpost' }]}
>
	<p>These are the projects I’ve built with teams at hackathons, starting with the most recent.</p>
</ProjectHead>

<Topic tone="sky" title="Beacon" id="beacon" wide>
	<p
		>We built Beacon at HackUTD 2026 for disasters that take out cell service. It lets phones pass
		SOS messages to each other over Bluetooth until one of them reaches a phone with signal.</p
	>
	<p
		>I wrote most of the code, including the protocol, the server, and much of the mobile apps and
		dashboard, and all of it is <a href="https://github.com/derricvarghese/HackUTD-2026"
			>on GitHub</a
		>.</p
	>
	{#snippet figure()}
		<Beacon />
		<Flow steps={relay} />
	{/snippet}
</Topic>

<Topic tone="amber" title="Passing messages along">
	<p
		>Because an SOS travels through strangers’ phones, it’s encrypted so that only the server can
		read it, and the phones in between see just the type of emergency and a location rounded to
		about a kilometer. Each message is also signed, so a phone will drop one that has been altered.</p
	>
	<p
		>Once the server receives a message, it sends a signed confirmation back through the same
		network to the person who asked for help.</p
	>
	{#snippet figure()}
		<Code label="What other phones can see, trimmed" html={envelope} />
		<Code label="What a phone does with a message" html={rules} />
	{/snippet}
</Topic>

<Topic
	tone="wine"
	title="Phones that go quiet"
	blob={{ shape: 'dome', tone: 'amber', big: ['Hello?'] }}
>
	<p
		>Someone who is badly hurt may not be able to send an SOS, so every phone sends a regular
		heartbeat during a disaster and the server flags any phone that stops while others nearby keep
		reporting. Phones that were low on battery are ranked lower, since that’s the more likely
		explanation.</p
	>
	{#snippet figure()}
		<Code label="silence.ts" html={distress} />
	{/snippet}
</Topic>

<Topic
	tone="dark"
	title="The AI part"
	blob={{ shape: 'circle', tone: 'red', big: ['±15'], small: 'points max' }}
>
	<p
		>Fixed rules score each case and set a minimum based on the type of emergency, and then a
		language model reads the message and can adjust the score by up to 15 points without going below
		that minimum. A second agent uses weather, flood, and travel data to suggest a responder, which
		a person has to approve.</p
	>
	{#snippet figure()}
		<Code label="rules.ts" html={score} />
	{/snippet}
</Topic>

<Topic tone="lemon" title="chorus" id="chorus">
	<p
		>chorus won 1st place at HackMHS7 in 2025. It estimates whether someone on a team is stuck by
		comparing their webcam, commits, and Slack activity with their own earlier reports.</p
	>
	<p><a href="https://github.com/alec-jensen/hackathon7">chorus on GitHub</a></p>
	{#snippet figure()}
		<Flow
			steps={[
				{ name: 'Webcam', text: 'It finds your face and averages your emotions.' },
				{ name: 'Commits', text: 'It collects commits and Slack messages from the same period.' },
				{ name: 'Gemini', text: 'Gemini turns all of it into a report on your mood.' }
			]}
		/>
	{/snippet}
</Topic>

<Topic tone="red" title="3FA File Explorer" id="3fa">
	<p
		>We built this for Hack Club Scrapyard in 2025, a hackathon for useless inventions. It asks for
		a password, a one-time code, and a hardware CAPTCHA every time you open a folder, rename a file,
		or refresh, and the CAPTCHA is a separate device that makes you win a game of Simon.</p
	>
	<p><a href="https://github.com/alec-jensen/hackclub-scrapyard">3FA File Explorer on GitHub</a></p>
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
	<p
		>NoteAI, from HackMHS in 2023, generates practice questions from your notes, then checks your
		answers and explains what you missed. I wrote the backend with FastAPI and GPT-3.5 Turbo, and
		you can find it <a href="https://github.com/alec-jensen/NoteAI">on GitHub</a>.</p
	>
</Topic>
