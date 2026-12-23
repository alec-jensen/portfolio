<script lang="ts">
	import '@fontsource/dm-mono/400.css';
	import '$lib/styles.css';
	import { page } from '$app/state';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import font from '$lib/fonts/google-sans-flex.woff2?url';
	import { stockUp, travel } from '$lib/pages';
	import { arrive, still, unfold } from '$lib/motion';
	import { onMount, tick } from 'svelte';
	import Eggs from '$lib/eggs/Eggs.svelte';
	import { TOTAL, eggs, find, say } from '$lib/eggs/found.svelte';
	import { reveal } from '$lib/reveal';
	import { place } from '$lib/place';
	import { snap } from '$lib/snap';

	let { children, data } = $props();

	const links = $derived([
		{ href: '/projects', label: 'Projects' },
		// Shows up with the first post.
		...(data.blog ? [{ href: '/blog', label: 'Blog' }] : []),
		{ href: '/about', label: 'About' },
		{ href: '/contact', label: 'Contact' }
	]);
	const keys: Record<string, string> = { h: '/', p: '/projects', a: '/about', c: '/contact' };

	let typed = '';
	let before = 0;
	let settle = () => {};
	let where: ReturnType<typeof place> | undefined;
	onNavigate(travel);
	afterNavigate(async () => {
		// On a new page the next letter is a shortcut again, however quickly it comes.
		before = 0;
		typed = '';
		where?.rest();
		settle();
		await tick();
		settle = reveal();
	});
	onMount(() => {
		// Counts visits, without cookies. It ignores localhost by itself.
		import('swetrix').then(({ init, trackViews }) => {
			init('fIgMo1EKZqCg', { apiURL: 'https://analytics.alecj.com/backend/v1/log' });
			trackViews();
		});
		const loose = snap();
		where = place();
		const enough = stockUp();
		return () => {
			enough();
			loose();
			where?.stop();
			settle();
		};
	});

	/** A link to somewhere on the same page scrolls there. Going to another page never does. */
	function glide(e: MouseEvent) {
		const link = (e.target as Element).closest?.('a');
		if (!link?.hash || link.pathname !== location.pathname || still()) return;
		const root = document.documentElement;
		root.style.scrollBehavior = 'smooth';
		const done = () => (root.style.scrollBehavior = '');
		addEventListener('scrollend', done, { once: true });
		setTimeout(done, 1500);
	}

	const WORDS = /(sos|duck|gravity|roll|debug|party|sudo|ping|coffee|vim|nessie)$/;
	const KONAMI =
		'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
	let pressed: string[] = [];
	let leaving = 0;
	let asking = $state(false);
	let answer = $state('');

	async function word(text: string) {
		const { run } = await import('$lib/eggs/words');
		return run(text);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.shiftKey && e.key !== ':')) return;
		if (e.key === 'Shift') return;
		if ((e.target as Element).closest?.('input:not([type=radio]), textarea, select, dialog'))
			return;
		clearTimeout(leaving);
		const alone = !before || e.timeStamp - before > 600;
		before = e.timeStamp;
		typed = (alone && !eggs.vim ? '' : typed) + (e.key.length === 1 ? e.key.toLowerCase() : ' ');
		typed = typed.slice(-12);
		pressed = [...pressed, e.key].slice(-10);
		if (eggs.vim) {
			if (!/:(q|wq|x)$/.test(typed)) return;
			eggs.vim = false;
			find('vim');
			return;
		}
		if (pressed.join(' ') === KONAMI) return void word('party');
		const hit = WORDS.exec(typed)?.[1];
		if (hit) {
			typed = '';
			word(hit);
		} else if (keys[e.key] && alone) {
			// A letter on its own goes to a page. The start of a word doesn't.
			leaving = window.setTimeout(() => goto(keys[e.key]), 260);
		}
	}

	async function ask(e: SubmitEvent) {
		e.preventDefault();
		const text = answer.trim().toLowerCase();
		answer = '';
		if (!text) return void (asking = false);
		if (eggs.vim && /^:(q|wq|x)!?$/.test(text)) {
			eggs.vim = false;
			find('vim');
		} else if (!(await word(text))) say('Nothing happens.');
	}
</script>

<svelte:head>
	<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="canonical" href="https://alecj.com{page.url.pathname}" />
	<meta property="og:site_name" content="Alec Jensen" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://alecj.com{page.url.pathname}" />
	<meta property="og:image:alt" content="Alec Jensen" />
	<meta property="og:image" content="https://alecj.com/og.png" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<svelte:window {onkeydown} onclickcapture={glide} />

<a class="skip" href="#content">Skip to content</a>

<header>
	<a class="logo" href="/" aria-label="Alec Jensen">
		<svg viewBox="0 0 64 64" aria-hidden="true">
			<path class="drop" d="M32 2H56a6 6 0 0 1 6 6V32A30 30 0 1 1 32 2z" />
			<path
				class="letter"
				d="M25.07 49Q19.54 49 16.44 46.55Q13.34 44.1 13.34 39.78Q13.34 34.8 17.28 32.16Q21.21 29.53 28.15 29.53Q30.97 29.53 33.12 29.92Q35.26 30.31 37.02 30.85V29.39Q37.02 27.25 35.26 26.14Q33.51 25.04 30.11 25.04Q27.11 25.04 24.76 25.71Q22.42 26.39 20.95 27.23Q19.36 27.92 17.89 27.59Q16.43 27.25 15.59 25.93Q14.67 24.52 15.1 22.96Q15.53 21.41 17.29 20.4Q19.71 18.93 23.6 17.96Q27.49 17 31.63 17Q40.13 17 44.39 20.11Q48.66 23.22 48.66 29.5V42.49Q48.66 45.11 47.04 46.81Q45.43 48.51 42.75 48.51Q40.42 48.51 38.78 47.26Q37.14 46 37.14 44.56V42.12L39.15 44.25H36.93Q35.32 46.23 32.31 47.62Q29.3 49 25.07 49ZM29.56 41.89Q32.67 41.89 34.61 40.34Q36.56 38.8 37.02 36.04V35.61Q35.81 35.17 34.15 34.93Q32.5 34.68 30.54 34.68Q27.83 34.68 26.09 35.62Q24.35 36.56 24.35 38.46Q24.35 40.27 25.79 41.08Q27.23 41.89 29.56 41.89Z"
			/>
		</svg>
	</a>
	<nav aria-label="Main">
		{#each links as { href, label } (href)}
			<a {href} aria-current={page.url.pathname.startsWith(href) ? 'page' : undefined}>{label}</a>
		{/each}
	</nav>
</header>

<main id="content" tabindex="-1">
	{@render children()}
</main>

<footer>
	<a class="mail" href="mailto:alec@alecj.com">alec@alecj.com</a>
	<ul>
		<li><a href="https://github.com/alec-jensen">GitHub</a></li>
		<li><a href="https://www.linkedin.com/in/alecjensen08/">LinkedIn</a></li>
		<li><a href="https://devpost.com/alec-jensen">Devpost</a></li>
		<li><a href="https://jensenphoto.net">Photography</a></li>
	</ul>
	<ul class="small">
		<li>
			<button onclick={() => (asking = !asking)}
				>© 2023–{new Date().getFullYear()} Alec Jensen</button
			>
		</li>
		<li><a href="/legal">Legal</a></li>
		<li><a href="https://status.alecj.com">Status</a></li>
		{#if eggs.found.length === TOTAL}
			<li in:arrive
				><button class="medal" onclick={() => (eggs.badge = true)}>Found all {TOTAL}</button></li
			>
		{/if}
	</ul>
	<!-- Other people from UT Dallas: https://github.com/ryanpolasky/utdring -->
	<div class="ring">
		<a
			class="step prev"
			href="https://ecs.utdring.com/#alecj.com?nav=prev"
			aria-label="Previous site in the ECS webring"><span>←</span></a
		>
		<a class="emblem" href="https://ecs.utdring.com/#alecj.com" aria-label="UT Dallas ECS webring"
			><i></i></a
		>
		<a
			class="step next"
			href="https://ecs.utdring.com/#alecj.com?nav=next"
			aria-label="Next site in the ECS webring"><span>→</span></a
		>
	</div>
	{#if asking}
		<form onsubmit={ask} transition:unfold>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				bind:value={answer}
				autofocus
				aria-label="Type a word"
				placeholder="Say the word"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
			/>
		</form>
	{/if}
</footer>

<Eggs />

<style>
	header {
		position: relative;
		z-index: 1;
		view-transition-name: top;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: calc(var(--gap) + 8px) calc(var(--gap) + 12px) 12px;
		font-weight: 600;
	}

	.logo {
		flex: none;
	}

	.logo svg {
		display: block;
		width: 44px;
		height: 44px;
		overflow: visible;
		transition: scale 0.6s var(--spring);
	}

	/* The drop swings round while the letter stays upright. */
	.drop {
		fill: var(--amber);
		transform-origin: 32px 32px;
		transition: rotate 0.8s var(--spring);
	}

	.letter {
		fill: var(--ink);
	}

	.logo:hover svg {
		scale: 1.1;
	}

	.logo:hover .drop {
		rotate: 90deg;
	}

	.logo:active svg {
		scale: 0.92;
	}

	nav {
		display: flex;
		gap: 4px;
	}

	nav a {
		text-decoration: none;
		position: relative;
		padding: 0.45em 1em;
		border-radius: 99px;
		transition:
			color 0.3s,
			background 0.25s,
			border-radius 0.5s var(--spring);
	}

	nav a:hover {
		background: rgba(255, 238, 218, 0.13);
		border-radius: 12px;
	}

	nav a[aria-current] {
		color: var(--ink);
	}

	/* Of its own, so that it can slide from one link to the next. */
	nav a[aria-current]::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: inherit;
		background: var(--cream);
		view-transition-name: here;
	}

	main {
		padding-inline: var(--gap);
		outline: none;
	}

	footer {
		padding: clamp(60px, 8vw, 130px) calc(var(--gap) + var(--pad)) 44px;
	}

	.mail {
		font-weight: 800;
		font-stretch: 112%;
		letter-spacing: -0.035em;
		font-size: clamp(32px, 8.2vw, 152px);
		line-height: 1;
		text-decoration: none;
		transition: color 0.3s;
	}

	.mail:hover {
		color: var(--lemon);
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3em 1.6em;
		margin-top: 30px;
		font-weight: 550;
	}

	.small {
		font-size: 15px;
		font-weight: 430;
		color: var(--cream-dim);
	}

	.small button {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
	}

	/* The emblem is one of the shapes, and it rolls towards whichever neighbor you point at. */
	.ring {
		display: flex;
		align-items: center;
		gap: 8px;
		width: max-content;
		margin-top: 26px;
	}

	.ring a {
		display: grid;
		place-items: center;
		text-decoration: none;
	}

	.step {
		width: 46px;
		height: 46px;
		border-radius: 50%;
		background: var(--ink-2);
		color: var(--cream);
		font-size: 19px;
		font-weight: 700;
		transition:
			border-radius 0.6s var(--spring),
			background 0.25s,
			color 0.25s;
	}

	.step span {
		transition: translate 0.5s var(--spring);
	}

	.step:hover {
		border-radius: 14px;
		background: var(--cream);
		color: var(--ink);
	}

	.prev:hover span {
		translate: -4px 0;
	}

	.next:hover span {
		translate: 4px 0;
	}

	.emblem {
		width: 84px;
		height: 66px;
		border-radius: 50% 14% 50% 14% / 60% 18% 60% 18%;
		background: var(--amber);
		color: var(--amber-ink);
		rotate: -4deg;
		transition:
			border-radius 0.8s var(--spring),
			rotate 0.8s var(--spring),
			translate 0.8s var(--spring);
	}

	.emblem i {
		width: 58px;
		aspect-ratio: 4 / 3;
		background: currentColor;
		mask: url('/icons/ecs-webring.svg') center / contain no-repeat;
	}

	.emblem:hover {
		border-radius: 14% 50% 14% 50% / 18% 60% 18% 60%;
		rotate: 5deg;
	}

	.prev:hover + .emblem {
		rotate: -16deg;
		translate: -3px 0;
	}

	.emblem:has(+ .next:hover) {
		rotate: 12deg;
		translate: 3px 0;
	}

	.small .medal {
		padding: 0.15em 0.9em 0.2em;
		border-radius: 99px;
		background: var(--red);
		color: #fff4e6;
		font-weight: 650;
		cursor: pointer;
	}

	input {
		width: min(260px, 100%);
		margin-top: 18px;
		padding: 0.6em 1.1em;
		border: 0;
		border-radius: 99px;
		background: var(--cream);
		color: var(--ink);
		font: inherit;
		font-size: 16px;
	}

	/* Easier to tap, without moving anything. */
	li a {
		padding-block: 0.4em;
	}

	.small a {
		text-decoration-color: transparent;
		transition: text-decoration-color 0.25s;
	}

	.small a:hover {
		text-decoration-color: currentColor;
	}

	.skip {
		position: absolute;
		left: 12px;
		top: -80px;
		z-index: 2;
		background: var(--cream);
		color: var(--ink);
		border-radius: 12px;
		padding: 0.5em 1em;
	}

	.skip:focus {
		top: 12px;
	}

	@media (max-width: 370px) {
		.logo svg {
			width: 36px;
			height: 36px;
		}

		header {
			gap: 0;
		}
	}

	@media (max-width: 620px) {
		header {
			font-size: 16px;
			padding-inline: calc(var(--gap) + 6px);
		}

		nav {
			gap: 0;
		}

		nav a {
			padding-inline: 0.7em;
		}
	}
</style>
