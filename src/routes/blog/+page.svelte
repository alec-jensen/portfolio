<script lang="ts">
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import { readable } from '$lib/date';

	let { data } = $props();

	const TONES = ['amber', 'sky', 'red', 'lemon', 'wine'] as const;
	const SHAPES: BlobProps['shape'][] = ['drop', 'circle', 'arch', 'leaf', 'square'];
</script>

<svelte:head>
	<title>Blog · Alec Jensen</title>
	<meta name="description" content="Alec Jensen writes about how the things he builds work." />
	<link rel="alternate" type="application/rss+xml" title="Alec Jensen" href="/blog/rss.xml" />
</svelte:head>

<div class="head">
	<h1>Blog</h1>
	<div class="blob"><Blob shape="leaf" tone="lemon" big={['How it', 'works']} /></div>
</div>

{#each data.posts as post, i (post.slug)}
	<a href="/blog/{post.slug}">
		<Panel tone={TONES[i % TONES.length]}>
			<div class="post">
				<div>
					<h2>{post.title}</h2>
					<p>{post.summary}</p>
					<p class="when">
						{#if post.draft}<b>Draft</b>{/if}
						<time datetime={post.date}>{readable(post.date)}</time>, {post.minutes} min
					</p>
				</div>
				<div class="shape">
					<Blob
						shape={SHAPES[i % SHAPES.length]}
						tone={i % TONES.length === 4 ? 'sky' : i % TONES.length === 2 ? 'cream' : 'wine'}
						big={['Read']}
					/>
				</div>
			</div>
		</Panel>
	</a>
{:else}
	<Panel tone="dark"><h2>Nothing here yet</h2></Panel>
{/each}

<p class="feed"><a class="pill line" href="/blog/rss.xml">RSS</a></p>

<style>
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.blob {
		flex: none;
		width: clamp(110px, 19vw, 360px);
		margin-right: clamp(4px, 3.5vw, 60px);
	}

	h1 {
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(34px, 5vw, 80px);
		font-size: clamp(64px, 15.5vw, 290px);
		line-height: 0.82;
	}

	a {
		display: block;
		text-decoration: none;
	}

	a > :global(section) {
		transition: border-radius 0.7s var(--spring);
	}

	a:hover > :global(section) {
		border-radius: 18px;
	}

	.post {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 30px clamp(24px, 5vw, 90px);
	}

	h2 {
		max-width: 13em;
		font-size: clamp(36px, 5.2vw, 96px);
	}

	.post p {
		margin-top: 22px;
		font-size: clamp(19px, 1.5vw, 24px);
	}

	.post .when {
		font-size: 17px;
		font-weight: 600;
	}

	.when b {
		margin-right: 0.5em;
		padding: 0.15em 0.7em;
		border-radius: 99px;
		background: var(--box);
		color: var(--box-text);
	}

	.shape {
		flex: none;
		width: clamp(110px, 14vw, 250px);
		transition:
			scale 0.7s var(--spring),
			rotate 0.7s var(--spring);
	}

	a:hover .shape {
		scale: 1.12;
		rotate: -8deg;
	}

	.feed {
		padding: 34px clamp(8px, 3vw, 54px) 0;
	}

	.feed a {
		display: inline-block;
	}

	@media (max-width: 700px) {
		.shape {
			display: none;
		}
	}
</style>
