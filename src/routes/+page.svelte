<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import Panel from '$lib/components/Panel.svelte';
	import Code from '$lib/components/Code.svelte';
	import Blob from '$lib/components/Blob.svelte';
	import HeroName from '$lib/components/HeroName.svelte';
	import { onView } from '$lib/motion';
	import { badges } from '$lib/badges';
	import Stages from '$lib/components/Stages.svelte';
	import { broken } from '$lib/demos/broken';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';
	import Beacon from '$lib/demos/Beacon.svelte';

	const rosman = `$ rosman init --distro humble
$ rosman up
$ rosman colcon build
$ rosman topic list`;

	/** The name works without any of this. The physics comes in once the page has settled. */
	const hero: Attachment<HTMLElement> = (node) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let stop = () => {};
		let gone = false;
		Promise.all([import('$lib/toys/hero'), document.fonts.ready]).then(([{ play }]) => {
			if (!gone) stop = play(node);
		});
		return () => {
			gone = true;
			stop();
		};
	};

	const person = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: 'Alec Jensen',
		url: 'https://alecj.com',
		image: 'https://alecj.com/alec.webp',
		affiliation: { '@type': 'CollegeOrUniversity', name: 'The University of Texas at Dallas' },
		sameAs: [
			'https://github.com/alec-jensen',
			'https://www.linkedin.com/in/alecjensen08/',
			'https://devpost.com/alec-jensen'
		]
	});
</script>

<svelte:head>
	<title>Alec Jensen</title>
	<meta
		name="description"
		content="Alec Jensen is a computer science student at UT Dallas working on a custom programming language, autonomous boats, and developer tools."
	/>
	{@html `<script type="application/ld+json">${person}</` + 'script>'}
</svelte:head>

<section class="hero" {@attach hero}>
	<HeroName />
	<div class="one">
		<Blob
			shape="corner"
			tone="sky"
			big={['Robot', 'boats']}
			small="RoboBoat"
			href="/projects/roboboat"
			loose
		/>
	</div>
	<div class="two-b">
		<Blob
			shape="circle"
			tone="red"
			big={['SOS']}
			small="with no signal"
			href="/projects/hackathons#beacon"
			loose
		/>
	</div>
	<p
		>I study computer science at UT Dallas, where I work on <a href="/projects/roboboat"
			>autonomous boats</a
		>. I also build <a href="/projects/firescript">a programming language</a>,
		<a href="/projects/rosman">robotics tools</a>, and <a href="/projects">other software</a>.</p
	>
</section>

<Panel tone="sky" id="roboboat">
	<div class="title">
		<h2>RoboBoat</h2>
		<div class="deco">
			<Blob {...badges.roboboat} href="/projects/roboboat" />
		</div>
	</div>
	<div class="split">
		<div>
			<p
				>RoboBoat is a competition for autonomous boats, which have to find their own way through a
				course of buoys. In high school I led software for <a href="https://mhsroboboat.com"
					>MHS Seals</a
				>, the only high school team there.</p
			>
			<p
				>Now I work on computer vision for <a href="https://github.com/RoboSub-UTD">Galaxsea</a>,
				the RoboBoat team in UTD RoboSub, which still runs the buoy detection model I trained for
				Seals.</p
			>
		</div>
		<!-- Without sound, so there is nothing to caption. -->
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			src="/video/roboboat-2026.mp4"
			poster="/video/roboboat-2026.webp"
			aria-label="The MHS Seals boat drives between a red and a green marker at RoboBoat 2026, turns near a red buoy, and crosses open water."
			width="960"
			height="540"
			preload="none"
			muted
			loop
			playsinline
			controls
			{@attach onView}
		></video>
	</div>
	<BoatCourse />
	<p class="more"><a class="pill" href="/projects/roboboat">Read about RoboBoat</a></p>
</Panel>

<Panel tone="red" id="firescript">
	<div class="title">
		<h2>firescript</h2>
		<div class="deco">
			<Blob {...badges.firescript} href="/projects/firescript" />
		</div>
	</div>
	<div class="split">
		<div>
			<p>
				firescript is a compiled language I’m building because I like Python but wish it were
				stricter, so the compiler catches mistakes before a program ever runs.
			</p>
			<p> These programs all have a mistake in them, and this is what it says about each one. </p>
		</div>
		<dl
			><div><dt>No LLVM</dt><dd>Custom x86-64 backend and assembler</dd></div><div
				><dt>No GC</dt><dd>Compile-time memory management</dd></div
			><div><dt>No C</dt><dd>Runtime written in firescript</dd></div></dl
		>
	</div>
	<div class="codes"><Stages stages={broken} label="Programs that don’t compile" wide /></div>
	<p class="more"><a class="pill" href="/projects/firescript">Read about firescript</a></p>
</Panel>

<div class="pair two work">
	<Panel tone="wine" id="rosman">
		<h2>rosman</h2>
		<p
			>Because ROS 2 ties each release to a specific Ubuntu version, I wrote rosman to wrap it in
			Docker so you can run ROS commands directly on Linux or Windows.</p
		>
		<Code html={rosman} />
		<p class="more"><a class="pill" href="/projects/rosman">Read about rosman</a></p>
	</Panel>
	<Panel tone="sky" id="sofar">
		<div class="title">
			<h2>sofar</h2>
			<div class="deco">
				<Blob {...badges.sofar} href="/projects/sofar" />
			</div>
		</div>
		<p
			>A personal budgeting app that automatically matches reimbursements, like a friend paying you
			back for dinner, against the original transaction.</p
		>
		<p
			>Payments are matched all at once with the Hungarian algorithm, and every budget decision is
			stored as an event, so any of them can be undone.</p
		>
		<p class="more">
			<a class="pill" href="/projects/sofar">Read about sofar</a>
		</p>
	</Panel>
</div>

<Panel tone="lemon" id="hackathons">
	<div class="title">
		<h2>Hackathons</h2>
		<div class="deco">
			<Blob {...badges.hackathons} href="/projects/hackathons#beacon" />
		</div>
	</div>
	<p class="about">
		You can’t always rely on cellular networks in a disaster, so at HackUTD 2026 we built Beacon, a
		mesh network that passes your SOS from phone to phone over Bluetooth until one of them has a
		connection.
	</p>
	<div class="mesh"><Beacon /></div>
	<ul class="hacks">
		<li id="chorus">
			<h3><a href="/projects/hackathons#chorus">chorus</a></h3>
			<p
				>An experiment that uses your webcam, commits, and Slack messages to notice when you’re
				stuck, so your team knows to check in.</p
			>
			<p class="where">1st place, HackMHS7, 2025</p>
		</li>
		<li id="3fa">
			<h3><a href="/projects/hackathons#3fa">3FA File Explorer</a></h3>
			<p>A file explorer that requires winning a round of Simon before opening a folder.</p>
			<p class="where">Hack Club Scrapyard, 2025</p>
		</li>
		<li id="noteai">
			<h3><a href="/projects/hackathons#noteai">NoteAI</a></h3>
			<p>A tool that generates practice questions from class notes.</p>
			<p class="where">HackMHS, 2023</p>
		</li>
	</ul>
	<p class="more buttons">
		<a class="pill" href="/projects/hackathons">See all hackathons</a>
		<a class="pill line" href="https://devpost.com/alec-jensen">Devpost</a>
	</p>
</Panel>

<div class="pair two work">
	<Panel tone="amber" id="homelab">
		<h2>Homelab</h2>
		<p
			>I host my own apps so that my files stay on my own hardware and I don’t need a subscription
			for each service. These are some of the ones I use.</p
		>
		<ol class="hops">
			<li>Nextcloud</li>
			<li>Memories</li>
			<li>mailcow</li>
			<li>Beszel</li>
		</ol>
		<p class="more"><a class="pill" href="/projects/homelab">See what I use</a></p>
	</Panel>
	<Panel tone="dark" id="kidney-bot">
		<div class="title">
			<h2>kidney bot</h2>
			<div class="deco">
				<Blob {...badges['kidney-bot']} href="/projects/kidney-bot" />
			</div>
		</div>
		<p
			>A Discord bot for moderation, music, and scam warnings that started as how I learned to code
			and stuck around as a long-term project.</p
		>
		<p
			>It also has a web dashboard that builds its forms from a description of each setting, so that
			I don’t have to write a separate form for every one.</p
		>
		<p class="more">
			<a class="pill" href="/projects/kidney-bot">Read about kidney bot</a>
		</p>
	</Panel>
</div>

<div class="also">
	<p>
		You can find the rest of my work on the <a href="/projects">projects page</a>, or see my
		photography at <a href="https://jensenphoto.net">jensenphoto.net</a>.
	</p>
	<div class="deco">
		<Blob
			shape="arch"
			tone="amber"
			big={['Photos']}
			small="jensenphoto.net"
			href="https://jensenphoto.net"
		/>
	</div>
</div>

<style>
	/*
	 * Everything in the hero is measured in --u, which shrinks with whichever runs out first, the width or
	 * the height. That way the whole thing is always on screen. 96px is the header above it.
	 */
	.hero {
		--u: min(1vw, calc((100svh - 96px) / 53));
		--big: calc(var(--u) * 6.6);
		--small: max(13px, calc(var(--u) * 1.5));
		position: relative;
		touch-action: pan-y;
		height: calc(100svh - 96px);
		min-height: 260px;
		padding: calc(var(--u) * 7.4) clamp(8px, 3vw, 54px) 0;
	}

	.hero p {
		position: absolute;
		z-index: 1;
		left: clamp(8px, 3vw, 54px);
		right: clamp(8px, 3vw, 54px);
		top: calc(var(--u) * 43.6);
		font-size: max(15px, calc(var(--u) * 1.75));
		line-height: 1.34;
		font-weight: 520;
		max-width: 31em;
	}

	.one,
	.two-b {
		position: absolute;
	}

	.hero :global(.drifter) {
		position: absolute;
		top: 0;
		left: 0;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		transition:
			background 0.3s,
			border-radius 0.6s var(--spring);
	}

	/* Letters thin out under the cursor, but not the one in your hand. */
	.hero :global(i.held) {
		font-weight: 800 !important;
	}

	.hero :global(.held) {
		cursor: grabbing;
		z-index: 4;
	}

	.one {
		width: calc(var(--u) * 34);
		height: calc(var(--u) * 23);
		right: 4vw;
		top: 0;
	}

	.two-b {
		--big: calc(var(--u) * 6);
		width: calc(var(--u) * 18);
		height: calc(var(--u) * 18);
		left: 4vw;
		top: calc(var(--u) * 24);
	}

	.split {
		margin: clamp(28px, 3.4vw, 56px) 0 clamp(34px, 4vw, 66px);
	}

	video {
		display: block;
		justify-self: end;
		align-self: center;
		width: 100%;
		max-width: 540px;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		border-radius: 28px;
	}

	.split p {
		margin-top: 0;
	}

	.split div > p + p {
		margin-top: 0.9em;
	}

	dl {
		display: grid;
		gap: 14px;
	}

	dl div {
		display: grid;
		grid-template-columns: 5.2em 1fr;
		align-items: baseline;
		gap: 16px;
	}

	dt {
		font-weight: 850;
		font-stretch: 112%;
		letter-spacing: -0.03em;
		font-size: clamp(30px, 2.9vw, 50px);
		line-height: 1;
		white-space: nowrap;
	}

	dl div {
		grid-template-columns: clamp(170px, 14.5vw, 270px) 1fr;
	}

	.codes {
		margin-top: 8px;
	}

	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	h2 {
		font-size: var(--name);
	}

	.two h2 {
		margin-bottom: 0.42em;
	}

	/* The two panels stretch to the same height, and their buttons sit on the same line. */
	.work :global(section) {
		display: flex;
		flex-direction: column;
	}

	.work .title {
		flex-wrap: nowrap;
		margin-bottom: clamp(28px, 3vw, 48px);
	}

	.work .deco {
		width: clamp(112px, 14vw, 240px);
		margin-block: 0;
	}

	.work .title h2 {
		flex: 1 1 0;
		min-width: min-content;
		margin-bottom: 0;
	}

	.work :global(figure) {
		margin-top: 28px;
	}

	.work p + p {
		margin-top: 1em;
	}

	.work .more {
		margin-top: auto;
		padding-top: 30px;
	}

	.about {
		max-width: 40em;
		margin-top: clamp(18px, 2vw, 32px);
	}

	.mesh {
		margin-top: clamp(28px, 3.4vw, 56px);
	}

	.hacks {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 34px clamp(22px, 2.6vw, 44px);
		margin-top: clamp(30px, 3.6vw, 60px);
	}

	.hacks li {
		display: flex;
		flex-direction: column;
	}

	.hacks p {
		font-size: var(--small-text);
	}

	.hacks h3 {
		margin-bottom: 0.5em;
	}

	.where {
		margin-top: auto;
		padding-top: 1em;
		font-weight: 650;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		max-width: none;
	}

	.hops {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 28px;
	}

	.hops li {
		background: var(--box);
		color: var(--box-text);
		font-weight: 600;
		font-size: 1rem;
		border-radius: 99px;
		padding: 0.75em 1.25em;
	}

	.hops li:nth-child(even) {
		border-radius: 14px;
	}

	.more {
		margin-top: 30px;
	}

	.title,
	.also {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
	}

	.deco {
		flex: none;
		width: clamp(112px, 16vw, 290px);
		margin-block: clamp(-44px, -2vw, -10px);
	}

	.also {
		padding: clamp(60px, 7vw, 110px) var(--pad) 0;
		font-size: clamp(24px, 2.6vw, 42px);
		line-height: 1.28;
		font-weight: 550;
		letter-spacing: -0.012em;
	}

	.also p {
		max-width: 22em;
	}

	@media (max-width: 860px) {
		.title,
		.also {
			flex-wrap: wrap;
		}

		.deco {
			width: 38vw;
			margin: 0 0 0 auto;
		}

		.hacks,
		.two {
			grid-template-columns: minmax(0, 1fr);
		}

		dl div {
			grid-template-columns: 138px 1fr;
		}
	}

	@media (max-width: 860px) and (orientation: portrait) {
		.hero {
			--u: min(1vw, calc((100svh - 96px) / 134));
			--big: calc(var(--u) * 15);
			--small: max(13px, calc(var(--u) * 3.8));
			/* What is left of the screen shows the top of the next panel. */
			height: min(calc(100svh - 96px), calc(var(--u) * 140));
			padding-top: calc(var(--u) * 53);
		}

		.hero p {
			top: calc(var(--u) * 95);
			font-size: max(15px, calc(var(--u) * 5.2));
		}

		.one {
			--big: calc(var(--u) * 12);
			width: calc(var(--u) * 58);
			height: calc(var(--u) * 42);
			right: 2vw;
		}

		.two-b {
			--big: calc(var(--u) * 10.5);
			width: calc(var(--u) * 32);
			height: calc(var(--u) * 32);
			left: 1vw;
			top: calc(var(--u) * 14);
		}
	}
</style>
