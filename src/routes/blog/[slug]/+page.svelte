<script lang="ts">
	import { readable } from '$lib/date';

	let { data } = $props();

	let read = $state(0);
	let article: HTMLElement;
	function measure() {
		const { top, height } = article.getBoundingClientRect();
		read = Math.min(1, Math.max(0, (innerHeight * 0.6 - top) / height));
	}
</script>

<svelte:window onscroll={measure} />

<svelte:head>
	<title>{data.post.title} · Alec Jensen</title>
	<meta name="description" content={data.post.summary} />
	<link rel="alternate" type="application/rss+xml" title="Alec Jensen" href="/blog/rss.xml" />
</svelte:head>

<i class="read" style:scale="{read} 1" aria-hidden="true"></i>

<article class="post" bind:this={article}>
	<header>
		<h1>{data.post.title}</h1>
		<p class="summary">{data.post.summary}</p>
		<p class="when">
			<time datetime={data.post.date}>{readable(data.post.date)}</time>, {data.post.minutes} min
		</p>
	</header>
	<div class="prose"><data.Content /></div>
</article>

<p class="more">
	<a class="pill" href="/blog">All posts</a>
	{#if data.next.slug !== data.post.slug}
		<a class="pill line" href="/blog/{data.next.slug}">{data.next.title}</a>
	{/if}
</p>

<style>
	.read {
		position: fixed;
		inset: 0 0 auto;
		z-index: 6;
		height: 8px;
		border-radius: 0 8px 8px 0;
		background: var(--red);
		transform-origin: 0 0;
	}

	header {
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(34px, 4vw, 64px);
	}

	h1 {
		max-width: 11em;
		font-size: clamp(42px, 8vw, 150px);
	}

	.summary {
		margin-top: clamp(26px, 3vw, 48px);
		font-size: clamp(21px, 2vw, 30px);
		font-weight: 520;
		line-height: 1.38;
	}

	.when {
		margin-top: 20px;
		color: var(--cream-dim);
	}

	.prose {
		padding: var(--pad);
		border-radius: var(--radius);
		background: var(--ink-2);
		--box: #120c0a;
		--box-text: var(--cream);
	}

	.prose :global(> *) {
		/* The same width for everything, however big its type is. */
		max-width: min(100%, 820px);
		margin-inline: auto;
	}

	.prose :global(p),
	.prose :global(li) {
		font-size: clamp(18px, 1.35vw, 21px);
		line-height: 1.65;
	}

	.prose :global(> * + *) {
		margin-top: 1.15em;
	}

	.prose :global(h2) {
		margin-top: 1.5em;
		font-size: clamp(32px, 3.4vw, 56px);
	}

	.prose :global(h3) {
		margin-top: 1.5em;
		font-size: clamp(23px, 2vw, 32px);
	}

	.prose :global(ul),
	.prose :global(ol) {
		padding-left: 1.3em;
		list-style: disc;
	}

	.prose :global(ol) {
		list-style: decimal;
	}

	.prose :global(blockquote) {
		padding: 0.9em 1.4em;
		border-radius: var(--radius-in);
		background: var(--wine);
	}

	.prose :global(img) {
		display: block;
		max-width: 100%;
		height: auto;
		border-radius: var(--radius-in);
	}

	.prose :global(pre) {
		padding: 26px 30px;
		overflow-x: auto;
		border-radius: var(--radius-in);
		background: var(--box);
		font-size: 15.5px;
		line-height: 1.7;
		tab-size: 4;
	}

	.prose :global(pre b) {
		font-weight: 400;
		color: #ff9e7a;
	}

	.prose :global(pre i) {
		font-style: normal;
		color: var(--lemon);
	}

	.prose :global(pre u) {
		text-decoration: none;
		opacity: 0.6;
	}

	.more {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		max-width: none;
		padding: 34px clamp(8px, 3vw, 54px) 0;
	}
</style>
