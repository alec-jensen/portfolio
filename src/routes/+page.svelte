<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import Panel from '$lib/components/Panel.svelte';
	import Code from '$lib/components/Code.svelte';
	import Blob from '$lib/components/Blob.svelte';
	import HeroName from '$lib/components/HeroName.svelte';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';
	import Beacon from '$lib/demos/Beacon.svelte';

	const rosman = `$ rosman init --distro humble
$ rosman up
$ rosman colcon build
$ rosman topic list`;

	const descriptor = `@dataclass(frozen=<b>True</b>)
<b>class</b> FieldDescriptor:
    name: <i>str</i>
    type: <i>FieldType</i>
    label: <i>str</i>
    help: <i>str</i>
    source: <i>str</i> = <u>"top_level"</u>
    default: <i>Any</i> = <b>None</b>
    ...`;

	const convert = `import @firescript/std.io.println;

apples: <i>int32</i> = <i>3</i>;
println(<i>"Apples: "</i> + apples);`;

	const converted = `<b>ERROR</b> Cannot implicitly convert 'int32' to
  'string'; use '(value as string)' for
  explicit conversion
> println("Apples: " + apples);
                     ^`;

	const undo = `<u>// sorted by id, highest first</u>
<b>for</b> _, r := <b>range</b> rs {
    <b>if</b> !reversed[r.id] {
        inForceUndo[r.id] = <i>true</i>
        reversed[r.target] = <i>true</i>
    }
}`;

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
</script>

<svelte:head>
	<title>Alec Jensen</title>
	<meta
		name="description"
		content="Alec Jensen is a computer science student at UT Dallas working on a custom programming language, autonomous boats, and developer tools."
	/>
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
			small="Beacon"
			href="/projects/hackathons#beacon"
			loose
		/>
	</div>
	<p
		>I study computer science at UT Dallas, where I work on <a href="/projects/firescript"
			>a programming language</a
		>, <a href="/projects/roboboat">autonomous boats</a>, and
		<a href="/projects">other software projects</a>.</p
	>
</section>

<Panel tone="sky" id="roboboat">
	<h2>RoboBoat</h2>
	<div class="split">
		<div>
			<p
				>In high school I led software for <a href="https://github.com/MHSeals">MHS Seals</a>, the
				only high school team at RoboBoat, where we built an autonomous boat to navigate a buoy
				course.</p
			>
			<p
				>Now I work on computer vision for the <a href="https://github.com/RoboSub-UTD">UT Dallas</a
				> team, which still runs the buoy detection model I trained for Seals.</p
			>
		</div>
		<p class="big">9th<small>in 2024, and 9th of 27 in 2025</small></p>
	</div>
	<BoatCourse />
	<p class="more"><a class="pill" href="/projects/roboboat">Read about RoboBoat</a></p>
</Panel>

<Panel tone="red" id="firescript">
	<div class="title">
		<h2>firescript</h2>
		<div class="deco">
			<Blob
				shape="leaf"
				tone="lemon"
				big={['0']}
				small="dependencies"
				href="/projects/firescript"
			/>
		</div>
	</div>
	<div class="split">
		<div>
			<p>
				firescript is a compiled language I’m writing from scratch, and it’s designed to be simple,
				explicit, and safe, so that the compiler catches mistakes before a program ever runs.
			</p>
			<p>
				For example, it never converts a number to a string on its own, and tells you how to do it
				instead.
			</p>
		</div>
		<dl
			><div><dt>No LLVM</dt><dd>Custom x86-64 backend and assembler</dd></div><div
				><dt>No GC</dt><dd>Compile-time memory management</dd></div
			><div><dt>No C</dt><dd>Runtime written in firescript</dd></div></dl
		>
	</div>
	<div class="codes">
		<Code html={convert} />
		<Code label="What the compiler says" html={converted} />
	</div>
	<p class="more"><a class="pill" href="/projects/firescript">Read about firescript</a></p>
</Panel>

<div class="pair two">
	<Panel tone="wine" id="rosman">
		<h2>rosman</h2>
		<p
			>Because ROS 2 ties each release to a specific Ubuntu version, I wrote rosman to wrap it in
			Docker so you can run ROS commands directly on Linux or Windows without WSL.</p
		>
		<Code html={rosman} />
		<p class="more"><a class="pill" href="/projects/rosman">Read about rosman</a></p>
	</Panel>
	<Panel tone="amber" id="homelab">
		<h2>Homelab</h2>
		<p
			>A guide to the self-hosted apps I’d recommend for replacing cloud subscriptions, and how to
			set up your first one.</p
		>
		<ol class="hops">
			<li>Nextcloud</li>
			<li>Memories</li>
			<li>mailcow</li>
			<li>Beszel</li>
		</ol>
		<p class="more"><a class="pill" href="/projects/homelab">View the guide</a></p>
	</Panel>
</div>

<Panel tone="lemon" id="hackathons">
	<div class="title">
		<h2>Hackathons</h2>
		<div class="deco">
			<Blob
				shape="pill"
				tone="wine"
				big={['Beacon']}
				small="HackUTD 2026"
				href="/projects/hackathons#beacon"
			/>
		</div>
	</div>
	<div class="mesh"><Beacon /></div>
	<ul class="hacks">
		<li>
			<h3><a href="/projects/hackathons#beacon">Beacon</a></h3>
			<p
				>A Bluetooth mesh app that relays SOS messages from phone to phone until one reaches cell
				service.</p
			>
			<p class="where">HackUTD 2026</p>
		</li>
		<li>
			<h3><a href="/projects/hackathons#chorus">chorus</a></h3>
			<p
				>A hackathon experiment that watches your webcam to detect when you’re stuck on a problem.</p
			>
			<p class="where">HackMHS7, 2025</p>
		</li>
		<li>
			<h3><a href="/projects/hackathons#3fa">3FA File Explorer</a></h3>
			<p>A file explorer that requires winning a round of Simon before opening a folder.</p>
			<p class="where">Hack Club Scrapyard, 2025</p>
		</li>
		<li>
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

<div class="pair two">
	<Panel tone="sky">
		<h3>sofar</h3>
		<p
			>A personal budgeting app that automatically matches reimbursements, like a friend paying you
			back for dinner, against the original transaction.</p
		>
		<p
			>Every decision goes into an event log so anything can be undone, using this loop to resolve
			which actions are still active:</p
		>
		<Code label="events.go" html={undo} />
		<p class="more">
			<a class="pill" href="/projects/sofar">Read about sofar</a>
		</p>
	</Panel>
	<Panel tone="dark">
		<h3>kidney bot</h3>
		<p
			>A Discord bot for moderation, music, and scam warnings that started as how I learned to code
			and stuck around as a long-term project.</p
		>
		<p
			>To avoid writing a separate form for each setting, the web dashboard generates its UI from
			field descriptors like this:</p
		>
		<Code label="settings/types.py" html={descriptor} />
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
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		gap: 30px clamp(30px, 5vw, 90px);
		align-items: end;
		margin: clamp(28px, 3.4vw, 56px) 0 clamp(34px, 4vw, 66px);
	}

	.big {
		font-weight: 900;
		font-size: clamp(110px, 16vw, 290px);
		line-height: 0.76;
		letter-spacing: -0.06em;
		display: flex;
		align-items: flex-end;
		gap: 0.1em;
	}

	.big small {
		font-size: clamp(18px, 1.5vw, 24px);
		font-weight: 600;
		letter-spacing: 0;
		line-height: 1.25;
		max-width: 8em;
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
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap);
	}

	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	.two h2 {
		font-size: clamp(min(48px, 12.2vw), 6.4vw, 118px);

		margin-bottom: 0.42em;
	}

	.two h3 {
		font-size: clamp(32px, 3.5vw, 62px);
		margin-bottom: 0.7em;
	}

	.two :global(figure) {
		margin-top: 28px;
	}

	.mesh {
		margin-top: clamp(28px, 3.4vw, 56px);
	}

	.hacks {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 34px clamp(22px, 2.6vw, 44px);
		margin-top: clamp(30px, 3.6vw, 60px);
	}

	.hacks li {
		display: flex;
		flex-direction: column;
	}

	.hacks h3 {
		font-size: clamp(25px, 2.1vw, 36px);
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

	@media (max-width: 1180px) {
		.hacks {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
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

		.codes,
		.split,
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
			--u: min(1vw, calc((100svh - 96px) / 150));
			--big: calc(var(--u) * 15);
			--small: max(13px, calc(var(--u) * 3.8));
			padding-top: calc(var(--u) * 74);
		}

		.hero p {
			top: calc(var(--u) * 116);
			font-size: max(15px, calc(var(--u) * 5.2));
		}

		.one {
			width: calc(var(--u) * 78);
			height: calc(var(--u) * 52);
			right: 1vw;
		}

		.two-b {
			--big: calc(var(--u) * 10.5);
			width: calc(var(--u) * 32);
			height: calc(var(--u) * 32);
			left: 1vw;
			top: calc(var(--u) * 40);
		}
	}
</style>
