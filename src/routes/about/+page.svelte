<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import { elastic } from '$lib/elastic';
	import { develop } from '$lib/motion';
	import Pit from '$lib/toys/Pit.svelte';

	// The same as in the list under Tools.
	const tools = [
		'Python',
		'Go',
		'TypeScript',
		'Java',
		'C++',
		'firescript',
		'ROS 2',
		'OpenCV',
		'YOLO',
		'Gazebo',
		'Svelte',
		'React',
		'Astro',
		'FastAPI',
		'Linux',
		'Docker',
		'Postgres',
		'MongoDB',
		'Nginx'
	];

	const awards = [
		['1st place, HackMHS7', '2025', '/projects/hackathons#chorus'],
		['9th of 27, RoboBoat', '2025', 'https://github.com/MHSeals'],
		['9th, RoboBoat', '2024', 'https://github.com/MHSeals'],
		['National semifinalist, CyberPatriot', '2024'],
		['4th place, HackMHS', '2023', '/projects/hackathons#noteai']
	];
</script>

<svelte:head>
	<title>About · Alec Jensen</title>
	<meta
		name="description"
		content="Alec Jensen is a full-stack developer and robotics engineer studying computer science at UT Dallas."
	/>
</svelte:head>

<div class="head">
	<div class="me" {@attach elastic}>
		<img
			src="/alec.webp"
			{@attach develop}
			alt="Alec Jensen, smiling, on a city street"
			width="460"
			height="460"
			draggable="false"
		/>
	</div>
	<h1>About</h1>
	<p> I’m a full-stack developer and robotics engineer, studying computer science at UT Dallas. </p>
</div>

<Panel tone="red">
	<div class="split">
		<h2>What I build</h2>
		<div>
			<p>
				Mostly the parts other people would import. <a href="/projects/firescript">My language</a>
				has its own assembler and executable writer. My mail comes from
				<a href="/projects/homelab">my own server</a>. I run ROS with
				<a href="/projects/rosman">a tool I wrote for it</a>.
			</p>
			<p>
				I like systems that are strict about mistakes. In <a href="/projects/firescript"
					>firescript</a
				>, a number that overflows stops the program instead of travelling through it, and a value
				you’ve given away can’t be used again.
			</p>
		</div>
	</div>
</Panel>

<div class="pair two">
	<Panel tone="sky">
		<h2>Day to day</h2>
		<p>Computer science at UT Dallas.</p>
		<p>
			Computer vision on the university’s RoboBoat team,
			<a href="https://github.com/RoboSub-UTD">Galaxsea</a>.
		</p>
		<p> Part time at Point of Rental Software, building internal tools for the product team. </p>
	</Panel>
	<Panel tone="amber">
		<h2>Start</h2>
		<p>
			I started with C on an Arduino Uno in 2018.
			<a href="https://github.com/alec-jensen/kidney-bot">Discord bots</a> are what really taught me
			to code. Then came
			<a href="https://github.com/alec-jensen/generalutils">Minecraft plugins</a>, and then
			<a href="/projects/firescript">a compiler</a>.
		</p>
		<p>
			At Martin High School I led software for the <a href="https://github.com/MHSeals">MHS Seals</a
			> RoboBoat team, was president of the computer science club and ran its hackathon.
		</p>
	</Panel>
</div>

<Panel tone="wine">
	<div class="split">
		<h2>Tools</h2>
		<dl>
			<div
				><dt>Languages</dt><dd
					>Python, Go, TypeScript, Java, C++, <a href="/projects/firescript">firescript</a></dd
				></div
			>
			<div><dt>Robotics</dt><dd>ROS 2, OpenCV, YOLO, Gazebo</dd></div>
			<div><dt>Web</dt><dd>Svelte, React, Astro, FastAPI</dd></div>
			<div><dt>Systems</dt><dd>Linux, Docker, Postgres, MongoDB, Nginx</dd></div>
		</dl>
	</div>
	<div class="play">
		<Pit items={tools} />
	</div>
</Panel>

<div class="pair two">
	<Panel tone="lemon">
		<h2>Results</h2>
		<dl>
			{#each awards as [what, when, href] (what)}
				<div class="flip"
					><dt>{when}</dt><dd
						>{#if href}<a {href}>{what}</a>{:else}{what}{/if}</dd
					></div
				>
			{/each}
		</dl>
	</Panel>
	<Panel tone="dark">
		<h2>Also</h2>
		<p>
			I play viola and write orchestral music. I’ve performed <em>Finlandia</em> and Skoryk’s
			<em>Melody</em> with full orchestra and choir.
		</p>
		<p>
			I shoot photos and video as <a href="https://jensenphoto.net">Jensen Photography</a>, and fly
			a drone.
		</p>
		<p
			>I run Fedora. Windows is for games with friends. Here’s <a href="/setup"
				>the rest of my setup</a
			>.</p
		>
	</Panel>
</div>

<style>
	.head {
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(40px, 5vw, 84px);
	}

	/* The same shape as the big blob on the home page. */
	.me {
		float: right;
		width: clamp(190px, 27vw, 480px);
		aspect-ratio: 1;
		margin: 0 clamp(0px, 3vw, 50px) 0 24px;
		overflow: hidden;
		border-radius: 50% 50% 14% 50%;
		rotate: 3deg;
		cursor: grab;
		touch-action: pan-y;
		transition:
			border-radius 0.9s var(--spring),
			rotate 0.9s var(--spring);
	}

	.me:hover {
		border-radius: 14% 50% 50% 50%;
		rotate: -2deg;
	}

	.me img {
		display: block;
		width: 112%;
		max-width: none;
		height: auto;
		translate: 0 -5%;
	}

	.head::after {
		content: '';
		display: block;
		clear: both;
	}

	h1 {
		font-size: clamp(64px, 15.5vw, 290px);
		line-height: 0.82;
	}

	.head p {
		margin-top: clamp(30px, 4vw, 60px);
		font-size: clamp(21px, 2vw, 30px);
		line-height: 1.38;
		font-weight: 520;
		max-width: 26em;
	}

	h2 {
		font-size: clamp(44px, 5.8vw, 108px);
	}

	.two h2 {
		margin-bottom: 0.5em;
	}

	.split {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 34px clamp(30px, 5vw, 88px);
	}

	.play {
		margin-top: clamp(30px, 4vw, 60px);
	}

	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: var(--gap);
	}

	dl {
		display: grid;
		gap: 14px;
	}

	dl div {
		display: grid;
		grid-template-columns: 7em 1fr;
		gap: 16px;
	}

	dt {
		opacity: 0.75;
	}

	dd {
		font-weight: 600;
	}

	@media (max-width: 860px) {
		.me {
			float: none;
			width: 62vw;
			margin: 0 0 30px auto;
		}

		.split,
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
