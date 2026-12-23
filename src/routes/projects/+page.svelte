<script lang="ts">
	import { slug } from '$lib/slug';
	import Panel from '$lib/components/Panel.svelte';
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';
	import { badges } from '$lib/badges';

	const main: {
		tone: 'red' | 'sky' | 'wine' | 'amber' | 'lemon' | 'dark';
		href: string;
		name: string;
		kind: string;
		text: string;
		blob: BlobProps;
	}[] = [
		{
			tone: 'red',
			href: '/projects/firescript',
			name: 'firescript',
			kind: 'Programming language',
			text: 'A compiled language for people who like Python but wish it were stricter.',
			blob: badges.firescript
		},
		{
			tone: 'sky',
			href: '/projects/roboboat',
			name: 'RoboBoat',
			kind: 'Robotics',
			text: 'Buoy detection and mapping for an autonomous boat, with an interactive demo.',
			blob: badges.roboboat
		},
		{
			tone: 'sky',
			href: '/projects/sofar',
			name: 'sofar',
			kind: 'Web app',
			text: 'A budgeting app that matches reimbursements to the original expense.',
			blob: badges.sofar
		},
		{
			tone: 'wine',
			href: '/projects/rosman',
			name: 'rosman',
			kind: 'Developer tool',
			text: 'A tool that runs any ROS 2 release in Docker on Linux or Windows.',
			blob: badges.rosman
		},
		{
			tone: 'dark',
			href: '/projects/kidney-bot',
			name: 'kidney bot',
			kind: 'Discord bot',
			text: 'A Discord bot for moderation and music that can detect raids and scammers.',
			blob: badges['kidney-bot']
		},
		{
			tone: 'amber',
			href: '/projects/homelab',
			name: 'Homelab',
			kind: 'Self-hosting',
			text: 'The self-hosted apps I use for my files, photos, and email.',
			blob: badges.homelab
		},
		{
			tone: 'lemon',
			href: '/projects/hackathons',
			name: 'Hackathons',
			kind: 'Team projects',
			text: 'Four team projects, including a Bluetooth mesh network for emergencies.',
			blob: badges.hackathons
		}
	];

	const rest = [
		{
			name: 'BedwarsResourceHud',
			text: 'A Fabric mod for Minecraft Bedwars that tracks your resources, generator timers, and bed.',
			href: 'https://github.com/alec-jensen/bedwarsresourcehud'
		},
		{
			name: 'GeneralUtils',
			text: 'A Minecraft server plugin written as a simpler replacement for Essentials.',
			href: 'https://github.com/alec-jensen/generalutils'
		},
		{
			name: 'Greenfoot 3D engine',
			text: 'A 3D renderer for Greenfoot, a Java teaching tool that only supports 2D.',
			href: 'https://github.com/alec-jensen/greenfoot-3d-engine'
		},
		{
			name: 'webserver',
			text: 'A web server written in Python with no external libraries.',
			href: 'https://github.com/alec-jensen/webserver'
		}
	];
</script>

<svelte:head>
	<title>Projects · Alec Jensen</title>
	<meta
		name="description"
		content="Things Alec Jensen has made: firescript, rosman, kidney bot, sofar, robot boats and more."
	/>
</svelte:head>

<div class="head">
	<h1>Projects</h1>
	<div class="blob"><Blob shape="circle" tone="cream" big={['Throw', 'me']} small="go on" /></div>
</div>

<div class="pair main">
	{#each main as { tone, href, name, kind, text, blob } (name)}
		<a {href} id={slug(name)}>
			<Panel {tone}>
				<p class="kind">{kind}</p>
				<h2>{name}</h2>
				<p>{text}</p>
				<div class="fact"><Blob {...blob} /></div>
			</Panel>
		</a>
	{/each}
</div>

<Panel tone="dark" id="more">
	<ul class="rows">
		{#each rest as { name, text, href } (name)}
			<li id={slug(name)}>
				<h3><a {href}>{name}</a></h3>
				<p>{text}</p>
			</li>
		{/each}
	</ul>
</Panel>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.blob {
		flex: none;
		width: 17vw;
		margin-right: clamp(4px, 3.5vw, 60px);
		--ratio: 1;
	}

	h1 {
		font-size: var(--h1);
		line-height: 0.82;
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(34px, 5vw, 80px);
	}

	.main {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: var(--gap);
	}

	.main a:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}

	.main a {
		display: grid;
		text-decoration: none;
		min-width: 0;
	}

	.main .kind {
		margin-bottom: 0.7em;
		font-size: var(--small-text);
		font-weight: 650;
		opacity: 0.8;
	}

	.main a > :global(section) {
		position: relative;
		transition:
			border-radius 0.7s var(--spring),
			padding 0.6s var(--spring);
	}

	.main a:hover > :global(section) {
		border-radius: 18px;
	}

	/* Peeks out of the corner, and comes out further when you point at the card. */
	.fact {
		position: absolute;
		right: clamp(16px, 2.6vw, 44px);
		bottom: clamp(16px, 2.6vw, 44px);
		width: clamp(92px, 11vw, 190px);
		transition:
			scale 0.7s var(--spring),
			rotate 0.7s var(--spring);
	}

	.main a:hover .fact {
		scale: 1.28;
		rotate: -10deg;
	}

	h2 {
		font-size: var(--name);
		margin-bottom: 0.5em;
	}

	.main p {
		line-height: 1.4;
		max-width: min(20em, 72%);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(34px, 3.6vw, 60px) clamp(28px, 4vw, 66px);
	}

	h3 {
		margin-bottom: 0.4em;
	}

	h3 a {
		text-decoration-color: rgba(255, 238, 218, 0.4);
	}

	h3 a:hover {
		text-decoration-color: currentColor;
	}

	li p {
		font-size: var(--small-text);
		color: var(--cream-dim);
	}

	@media (max-width: 1000px) {
		ul {
			grid-template-columns: 1fr 1fr;
		}
	}

	@media (max-width: 700px) {
		.main,
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* No room for the small print in a shape this size. */
	@media (max-width: 560px) {
		.head .blob :global(small) {
			display: none;
		}
	}
</style>
