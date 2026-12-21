<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import Panel from '$lib/components/Panel.svelte';
	import Code from '$lib/components/Code.svelte';
	import MachineCode from '$lib/components/MachineCode.svelte';
	import Blob from '$lib/components/Blob.svelte';
	import HeroName from '$lib/components/HeroName.svelte';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';
	import Mesh from '$lib/demos/Mesh.svelte';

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
		content="Alec Jensen builds a programming language, autonomous robots and self-hosted infrastructure, and studies computer science at UT Dallas."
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
	<p>
		I work on <a href="/projects/firescript">compilers</a>,
		<a href="/projects/roboboat">autonomous robots</a> and
		<a href="/projects/homelab">the infrastructure</a> under them. Computer science at UT Dallas.
	</p>
</section>

<Panel tone="sky" id="roboboat">
	<h2>RoboBoat</h2>
	<div class="split">
		<div>
			<p>
				An international competition for fully autonomous boats. Nobody touches the controls during
				a run, so the boat has to find, identify and remember every buoy by itself.
			</p>
			<p>
				I led the software for <a href="https://github.com/MHSeals">MHS Seals</a>, the only high
				school team in a field of mostly universities. I also work on computer vision for
				<a href="https://github.com/RoboSub-UTD">UT Dallas</a>, who use my buoy model.
			</p>
		</div>
		<p class="big">9th<small>in 2024, and 9th of 27 in 2025</small></p>
	</div>
	<BoatCourse />
	<p class="more"><a class="pill" href="/projects/roboboat">How the boat works</a></p>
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
				A statically typed language where memory is managed by ownership at compile time. The
				compiler takes it from source code to a finished Windows program on its own.
			</p>
			<p>Pick a line to see what it compiles to. Even that subtraction is overflow checked.</p>
		</div>
		<dl>
			<div><dt>No LLVM</dt><dd>it has its own assembler and writes the .exe itself</dd></div>
			<div><dt>No GC</dt><dd>the compiler works out where everything gets freed</dd></div>
			<div><dt>No C</dt><dd>the runtime is firescript all the way down</dd></div>
		</dl>
	</div>
	<MachineCode />
	<p class="more"><a class="pill" href="/projects/firescript">How the compiler works</a></p>
</Panel>

<div class="pair two">
	<Panel tone="wine" id="rosman">
		<h2>rosman</h2>
		<p>
			Each ROS 2 release is tied to a version of Ubuntu. rosman reads one file in your repo, runs
			the matching release in Docker, and forwards your commands so it feels installed. It works on
			Linux and on Windows without WSL.
		</p>
		<Code html={rosman} />
		<p class="more"><a class="pill" href="/projects/rosman">How it works</a></p>
	</Panel>
	<Panel tone="amber" id="homelab">
		<h2>Homelab</h2>
		<p>
			I’d rather run software than rent it. Files, photos and email all have a self-hosted version
			that’s worth the trouble.
		</p>
		<p>These are the ones I get the most out of, and how to start with your own.</p>
		<ol class="hops">
			<li>Nextcloud</li>
			<li>Memories</li>
			<li>mailcow</li>
			<li>Beszel</li>
		</ol>
		<p class="more"><a class="pill" href="/projects/homelab">What I recommend</a></p>
	</Panel>
</div>

<Panel tone="lemon" id="hackathons">
	<div class="title">
		<h2>Hackathons</h2>
		<div class="deco">
			<Blob
				shape="pill"
				tone="wine"
				big={['Zero', 'bars']}
				small="no problem"
				href="/projects/hackathons#beacon"
			/>
		</div>
	</div>
	<div class="mesh"><Mesh /></div>
	<ul class="hacks">
		<li>
			<h3><a href="/projects/hackathons#beacon">Beacon</a></h3>
			<p>
				When cell service goes down, phones pass encrypted SOS messages to each other over Bluetooth
				until one gets signal. Relays can tell if a message was altered but can’t read it.
			</p>
			<p class="where">HackUTD 2026</p>
		</li>
		<li>
			<h3><a href="/projects/hackathons#chorus">chorus</a></h3>
			<p>
				Works out when a teammate is stuck from their webcam, their commits and the team’s Slack.
				Not intended for actual use.
			</p>
			<p class="where">HackMHS7, 2025</p>
		</li>
		<li>
			<h3><a href="/projects/hackathons#3fa">3FA File Explorer</a></h3>
			<p>
				Needs a password, a one-time code and a hardware CAPTCHA. The CAPTCHA makes you win a game
				of Simon.
			</p>
			<p class="where">Hack Club Scrapyard, 2025</p>
		</li>
		<li>
			<h3><a href="/projects/hackathons#noteai">NoteAI</a></h3>
			<p>Turns your notes into practice questions, marks your answers and explains the misses.</p>
			<p class="where">HackMHS, 2023</p>
		</li>
	</ul>
	<p class="more buttons">
		<a class="pill" href="/projects/hackathons">How they work</a>
		<a class="pill line" href="https://devpost.com/alec-jensen">Devpost</a>
	</p>
</Panel>

<div class="pair two">
	<Panel tone="sky">
		<h3>sofar</h3>
		<p>
			A self-hosted budgeting app in Go and Postgres. When a friend sends me money, it works out
			which of my expenses they’re paying me back for.
		</p>
		<p>
			Budget decisions go into a log that is only ever added to. Undo writes a new event that
			reverses an old one, so nothing is lost and any earlier day can be rebuilt.
		</p>
		<Code label="events.go" html={undo} />
		<p class="more">
			<a class="pill" href="/projects/sofar">How it works</a>
		</p>
	</Panel>
	<Panel tone="dark">
		<h3>kidney bot</h3>
		<p>
			A Discord moderation bot, made of a Python bot, a FastAPI service and a React dashboard over
			MongoDB.
		</p>
		<p>
			Each setting is described once. The API serves the description, and the dashboard builds its
			form from it, so a new setting needs no new interface code.
		</p>
		<Code label="settings/types.py" html={descriptor} />
		<p class="more">
			<a class="pill" href="/projects/kidney-bot">How it works</a>
		</p>
	</Panel>
</div>

<div class="also">
	<p>
		There’s <a href="/projects">more in Projects</a>. I also play viola, and my photography has
		<a href="https://jensenphoto.net">its own site</a>.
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
