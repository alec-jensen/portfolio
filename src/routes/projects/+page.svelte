<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';

	const main: {
		tone: 'red' | 'sky' | 'wine' | 'amber' | 'lemon';
		href: string;
		name: string;
		text: string;
		blob: BlobProps;
	}[] = [
		{
			tone: 'red',
			href: '/projects/firescript',
			name: 'firescript',
			text: 'A statically typed language and a compiler that writes its own machine code.',
			blob: { shape: 'leaf', tone: 'lemon', big: ['No', 'LLVM'] }
		},
		{
			tone: 'sky',
			href: '/projects/roboboat',
			name: 'RoboBoat',
			text: 'A boat that only needs its camera to see a buoy once.',
			blob: { shape: 'circle', tone: 'red', big: ['9th'], small: 'of 27' }
		},
		{
			tone: 'wine',
			href: '/projects/rosman',
			name: 'rosman',
			text: 'ROS 2 in Docker that feels installed, down to tab completion.',
			blob: { shape: 'arch', tone: 'sky', big: ['ROS 2'] }
		},
		{
			tone: 'amber',
			href: '/projects/homelab',
			name: 'Homelab',
			text: 'The self-hosted apps I’d recommend, and how to start.',
			blob: { shape: 'pill', tone: 'red', big: ['Self', 'hosted'] }
		},
		{
			tone: 'red',
			href: '/projects/kidney-bot',
			name: 'kidney bot',
			text: 'A Discord bot that spots raids and scammers, and builds its own dashboard.',
			blob: { shape: 'pill', tone: 'amber', big: ['Discord'] }
		},
		{
			tone: 'sky',
			href: '/projects/sofar',
			name: 'sofar',
			text: 'A budgeting app that works out which friend paid you back for what.',
			blob: { shape: 'drop', tone: 'lemon', big: ['Undo'], small: 'anything' }
		},
		{
			tone: 'lemon',
			href: '/projects/hackathons',
			name: 'Hackathons',
			text: 'A mesh network that gets SOS messages out without cell service.',
			blob: { shape: 'drop', tone: 'wine', big: ['1st'], small: 'HackMHS7' }
		}
	];

	const rest = [
		{
			name: 'BedwarsResourceHud',
			text: 'A Fabric mod for Minecraft that tracks resources, beds and threats.',
			href: 'https://github.com/alec-jensen/bedwarsresourcehud'
		},
		{
			name: 'GeneralUtils',
			text: 'A Minecraft server plugin that replaces Essentials and does only what you ask of it.',
			href: 'https://github.com/alec-jensen/generalutils'
		},
		{
			name: 'Greenfoot 3D engine',
			text: '3D rendering in Greenfoot, a Java teaching tool built for 2D games.',
			href: 'https://github.com/alec-jensen/greenfoot-3d-engine'
		},
		{
			name: 'webserver',
			text: 'A web server in Python that also lets you write the HTML in Python.',
			href: 'https://github.com/alec-jensen/webserver'
		}
	];
</script>

<svelte:head>
	<title>Projects · Alec Jensen</title>
	<meta
		name="description"
		content="Compilers, robotics, infrastructure and smaller projects by Alec Jensen."
	/>
</svelte:head>

<div class="head">
	<h1>Projects</h1>
	<div class="blob"><Blob shape="circle" tone="cream" big={['Throw', 'me']} small="go on" /></div>
</div>

<div class="pair main">
	{#each main as { tone, href, name, text, blob } (name)}
		<a {href}>
			<Panel {tone}>
				<h2>{name}</h2>
				<p>{text}</p>
				<div class="fact"><Blob {...blob} /></div>
			</Panel>
		</a>
	{/each}
</div>

<Panel tone="dark">
	<ul class="rows">
		{#each rest as { name, text, href } (name)}
			<li>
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
		font-size: clamp(50px, 14.6vw, 290px);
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
		font-size: clamp(46px, 6.2vw, 116px);
		margin-bottom: 0.5em;
	}

	.main p {
		font-size: clamp(19px, 1.6vw, 25px);
		line-height: 1.4;
		max-width: min(20em, 72%);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(34px, 3.6vw, 60px) clamp(28px, 4vw, 66px);
	}

	h3 {
		font-size: clamp(23px, 1.9vw, 30px);
		margin-bottom: 0.4em;
	}

	h3 a {
		text-decoration-color: rgba(255, 238, 218, 0.4);
	}

	h3 a:hover {
		text-decoration-color: currentColor;
	}

	li p {
		font-size: 17px;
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
