<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import Hops from '$lib/components/Hops.svelte';
	import Beacon from '$lib/demos/Beacon.svelte';
	import Simon from '$lib/demos/Simon.svelte';

	const relay = [
		{ name: 'Ask', text: 'You send an SOS, even though your phone has no signal.' },
		{ name: 'Pass on', text: 'The phones around you hand it to each other over Bluetooth.' },
		{
			name: 'Get out',
			text: 'It leaves through the first phone that still has internet, or straight to responders in range.'
		},
		{ name: 'Answer', text: 'Responders get your location, and you hear that it arrived.' }
	];

	const refresh = `<b>async function</b> handleRefresh() {
  <b>if</b> (!(<b>await</b> verifyOTP()))
    <b>return</b>;
  <b>await</b> navigateTo(
    currentWorkingDir);
}`;
</script>

<ProjectHead
	blob={{ ...badges.hackathons, href: '#beacon' }}
	title="Hackathons"
	description="Things I've made at hackathons: Beacon, chorus, 3FA File Explorer and NoteAI."
	links={[{ href: 'https://devpost.com/alec-jensen', label: 'Devpost' }]}
>
	<p>These are the projects I’ve built with teams at hackathons, starting with the most recent.</p>
</ProjectHead>

<Topic tone="sky" title="Beacon" id="beacon" wide>
	<p
		>You can’t always rely on cellular networks in a disaster, because the storm that puts you in
		danger can take out the towers too. We built Beacon at HackUTD 2026 to keep people connected
		when that happens, with a mesh network of phones that routes your SOS to the nearest connection.</p
	>
	<p
		>I wrote most of the code, including the protocol, the server, and much of the mobile apps and
		dashboard, and all of it is <a href="https://github.com/derricvarghese/HackUTD-2026"
			>on GitHub</a
		>. It works on real phones, and an SOS can pass between Android and iPhone.</p
	>
	{#snippet figure()}
		<Beacon />
		<Flow steps={relay} />
	{/snippet}
</Topic>

<TopicPair>
	<Topic tone="amber" title="Private on the way">
		<p
			>Your SOS goes through strangers’ phones, so it’s encrypted and they only see the type of
			emergency and a location rounded to about a kilometer. It’s also signed, which lets a phone
			drop any message that was altered.</p
		>
		<p
			>With an iPhone and an Android phone in the same mesh, neither company’s own way of connecting
			nearby devices works, so Beacon uses plain Bluetooth Low Energy, which both support without
			pairing.</p
		>
	</Topic>

	<Topic tone="wine" title="Phones that go quiet">
		<p
			>Someone who is badly hurt may not be able to send an SOS, so phones check in regularly during
			a disaster and the server flags any that stop while others nearby keep reporting. Phones that
			were low on battery are ranked lower, since that’s the more likely explanation.</p
		>
		<p
			>A quiet phone usually just lost its connection, so the server treats it as a reason to look
			and never as proof that someone is hurt.</p
		>
	</Topic>
</TopicPair>

<Topic tone="lemon" title="How far a message goes">
	<p
		>Every phone that passes a message on spends battery and Bluetooth time that somebody else may
		need, so each message has a limit on how many phones it can go through and how long it lasts.
		The most urgent ones get the most of both.</p
	>
	<p
		>Phones also remember what they’ve already seen and drop repeats, so nothing goes around in
		circles. They keep carrying a message until it expires, and pass it on when they meet a phone
		that hasn’t seen it. The sender signs the limits, which means a phone along the way can’t raise
		them.</p
	>
	{#snippet figure()}
		<Hops />
	{/snippet}
</Topic>

<Topic tone="dark" title="Who needs help first">
	<p
		>Responders can’t reach everyone at once in a disaster, so the server works out which cases are
		most urgent. Fixed rules score each one right away and set a minimum based on the type of
		emergency, so someone who is trapped in rising water is always near the top.</p
	>
	<p
		>A language model then reads the message for details the rules miss. It can only move the score
		by 15 points out of 100 and never below the minimum, and if it fails, the score from the rules
		stands. A second agent uses weather, flood, and travel data to suggest a responder, which a
		person has to approve.</p
	>
</Topic>

<Topic tone="wine" title="chorus" id="chorus" wide>
	<p
		>chorus notices when someone on a team is stuck, so that the rest of the team knows to check in
		with them. It won 1st place at HackMHS7 in 2025.</p
	>
	<p
		>It compares each person’s webcam, commits, and Slack activity with their own earlier reports.
		We only made it as an experiment and it isn’t meant for real teams, because a face is an
		unreliable sign of how someone is doing and a webcam that watches you work is invasive.</p
	>
	<p><a href="https://github.com/alec-jensen/hackathon7">chorus on GitHub</a></p>
	{#snippet figure()}
		<Flow
			steps={[
				{ name: 'Webcam', text: 'It finds your face and averages the emotions it detects.' },
				{ name: 'Commits', text: 'It collects commits and Slack messages from the same period.' },
				{
					name: 'Gemini',
					text: 'Gemini compares it with your last reports and guesses whether you’re stuck.'
				}
			]}
		/>
	{/snippet}
</Topic>

<Topic tone="red" title="3FA File Explorer" id="3fa">
	<p
		>3FA File Explorer makes opening a folder as difficult as possible, because we built it for Hack
		Club Scrapyard in 2025, which was a hackathon for useless inventions.</p
	>
	<p
		>It asks for a password, a one-time code, and a hardware CAPTCHA every time you open a folder,
		rename a file, or refresh, and the CAPTCHA is a separate device that makes you win a game of
		Simon.</p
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
		>NoteAI helps students practice what they’ve already learned, by turning their class notes into
		questions. It then checks the answers and explains what they missed.</p
	>
	<p
		>We made it at HackMHS in April 2023, less than two months after OpenAI released the GPT-3.5
		Turbo API, and I wrote the backend with that and FastAPI. Turning notes into practice questions
		has since become a common feature in study apps. You can find it
		<a href="https://github.com/alec-jensen/NoteAI">on GitHub</a>.</p
	>
</Topic>
