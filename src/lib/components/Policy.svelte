<script lang="ts">
	import Change from '$lib/components/Change.svelte';
	import { onMount, type Snippet } from 'svelte';
	import Blob, { type BlobProps } from './Blob.svelte';
	import { decode } from '$lib/cipher';

	/**
	 * The frame around a policy: a shape to play with and a counter that takes you to the next section. The text
	 * itself is never touched.
	 */
	let {
		mark,
		shape,
		tone,
		toy,
		longest = 11,
		children
	}: {
		mark: string;
		shape: BlobProps['shape'];
		tone: BlobProps['tone'];
		/** What the shape does when you press it. */
		toy?: 'size' | 'redact' | 'decode' | 'thanks';
		/** Letters in the longest word of the heading, which has to fit beside the shape. */
		longest?: number;
		children: Snippet;
	} = $props();

	const LABELS = {
		size: 'Change the text size',
		redact: 'Black out the page, or bring it back',
		decode: 'Scramble the headings',
		thanks: 'Throw confetti'
	};

	let article: HTMLElement;
	let clauses: HTMLElement[] = [];
	let total = $state(0);
	let at = $state(0);
	let size = $state(0);
	let redacted = $state(false);
	/** The counter sits on top of the text on small screens, so there it leaves when the page stops moving. */
	let moving = $state(false);
	let rest = 0;

	async function play() {
		if (toy === 'size') size = (size + 1) % 3;
		else if (toy === 'redact') redacted = !redacted;
		else if (toy === 'decode') for (const h of article.querySelectorAll('h1, h2')) decode(h, 1000);
		else if (toy === 'thanks') (await import('$lib/eggs/words')).party();
	}

	function measure() {
		const line = innerHeight * 0.45;
		moving = true;
		clearTimeout(rest);
		rest = window.setTimeout(() => (moving = false), 1600);
		at = clauses.filter((c) => c.getBoundingClientRect().top < line).length;
	}

	function next() {
		const to = at >= total ? article : clauses[at];
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		to.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
	}

	onMount(() => {
		clauses = [...article.querySelectorAll<HTMLElement>('.clause')].map((c) =>
			c.closest('section')!
		);
		total = clauses.length;
		measure();
	});
</script>

<svelte:window onscroll={measure} onresize={measure} />

<article
	class={['policy', `size-${size}`, { redacted }]}
	style:--word={longest}
	style:--big="{mark.length > 2 ? 36 : 46}cqw"
	bind:this={article}
>
	<div class="mark">
		<Blob {shape} {tone} big={[mark]} act={toy && play} label={toy && LABELS[toy]} />
	</div>
	{@render children()}
</article>

{#if total > 2}
	<button
		class={['count', { idle: !moving }]}
		style:--turn="{at * 24}deg"
		aria-label={at >= total ? 'Back to the top' : `Go to section ${at + 1} of ${total}`}
		onclick={next}
	>
		<i class={['a', 'b', 'c', 'd'][at % 4]}></i>
		<span><Change text={String(at)} y={16} /><small>/{total}</small></span>
	</button>
{/if}

<style>
	.mark {
		float: right;
		width: clamp(120px, 22vw, 380px);
		margin: clamp(10px, 3vw, 50px) clamp(0px, 3vw, 50px) 20px 30px;
		--ratio: 1;
	}

	.count {
		position: fixed;
		right: 22px;
		bottom: 22px;
		z-index: 5;
		display: grid;
		place-items: center;
		width: 84px;
		height: 84px;
		color: var(--ink);
		cursor: pointer;
	}

	.count i {
		position: absolute;
		inset: 0;
		background: var(--cream);
		border: 4px solid var(--ink);
		border-radius: 50%;
		rotate: var(--turn);
		transition:
			border-radius 0.8s var(--spring),
			rotate 0.8s var(--spring),
			scale 0.5s var(--spring);
	}

	.count:hover i {
		scale: 1.12;
	}

	.count .b {
		border-radius: 28%;
	}

	.count .c {
		border-radius: 50% 8% 50% 50%;
	}

	.count .d {
		border-radius: 14% 50% 14% 50%;
	}

	.count span {
		position: relative;
		font-size: 27px;
		font-weight: 850;
		letter-spacing: -0.03em;
	}

	.count small {
		font-size: 15px;
		font-weight: 650;
		letter-spacing: 0;
	}

	@media (max-width: 1200px) {
		.count {
			transition:
				opacity 0.4s,
				visibility 0.4s;
		}

		.count.idle:not(:hover, :focus-visible) {
			opacity: 0;
			visibility: hidden;
		}
	}

	@media (max-width: 700px) {
		.mark {
			width: 30vw;
			margin: 6px 0 14px 16px;
		}

		.count {
			right: 12px;
			bottom: 12px;
			width: 64px;
			height: 64px;
		}

		.count span {
			font-size: 21px;
		}

		.count small {
			font-size: 12px;
		}
	}
</style>
