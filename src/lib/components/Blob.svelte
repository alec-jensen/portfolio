<script lang="ts" module>
	export interface BlobProps {
		shape: 'corner' | 'circle' | 'leaf' | 'arch' | 'pill' | 'square' | 'drop' | 'dome';
		tone: 'sky' | 'red' | 'amber' | 'lemon' | 'wine' | 'cream';
		/** One entry per line. Keep it to a word or two. */
		big: string[];
		small?: string;
		href?: string;
		/** What it does when pressed. Needs a label. */
		act?: () => void;
		label?: string;
		/** Moved around by something else, so it leaves out its own springs. */
		loose?: boolean;
	}
</script>

<script lang="ts">
	import { elastic } from '$lib/elastic';

	/** A geometric shape with a few big words in it. You can grab it and throw it around. */
	let { shape, tone, big, small, href, act, label, loose }: BlobProps = $props();

	const shapes = ['corner', 'circle', 'leaf', 'arch', 'pill', 'square', 'drop', 'dome'] as const;
	let turned = $state(0);
	const now = $derived(shapes[(shapes.indexOf(shape) + turned) % shapes.length]);
	function morph() {
		turned++;
		window.dispatchEvent(new CustomEvent('egg', { detail: 'morph' }));
	}

	/** Type size that fits the longest line, as a share of the blob's width. */
	const fit = $derived(
		Math.min(40, 112 / Math.max(...big.map((line) => line.length))) *
			// Two lines and some small print are a lot for the flat shapes.
			(big.length > 1 && small && /pill|dome/.test(now) ? 0.78 : 1)
	);
</script>

<svelte:element
	this={href ? 'a' : act ? 'button' : 'div'}
	aria-label={label}
	aria-hidden={!href && !act && !small && /^\W+$/.test(big.join('')) ? 'true' : undefined}
	onclick={act}
	{href}
	class={['blob', now, tone]}
	ondblclick={href || act ? undefined : morph}
	draggable="false"
	{@attach !loose && elastic}
>
	<strong style:--fit="{fit}cqw"
		>{#each big as line (line)}<span>{line}</span>{/each}</strong
	>
	{#if small}<small>{small}</small>{/if}
</svelte:element>

<style>
	.blob {
		position: relative;
		container-type: inline-size;
		width: 100%;
		height: 100%;
		padding: 0;
		font-weight: inherit;
		aspect-ratio: var(--ratio, auto);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		text-decoration: none;
		cursor: grab;
		user-select: none;
		touch-action: pan-y;
		transition:
			border-radius 0.9s var(--spring),
			rotate 0.9s var(--spring);
	}

	.blob:active {
		cursor: grabbing;
		z-index: 3;
	}

	/* Three round corners and one tight one. The tight one moves when you point at it. */
	.corner {
		border-radius: 35% 35% 9% 35% / 52% 52% 13% 52%;
		rotate: 3deg;
		align-items: flex-start;
		text-align: left;
		padding-left: 17%;
	}

	.corner:hover {
		border-radius: 9% 35% 35% 35% / 13% 52% 52% 52%;
		rotate: -2deg;
	}

	.circle {
		--ratio: 1;
		border-radius: 50%;
		rotate: -6deg;
	}

	.circle:hover {
		border-radius: 24%;
		rotate: 0deg;
	}

	.leaf {
		--ratio: 1.2;
		border-radius: 12% 50% 12% 50% / 14% 60% 14% 60%;
		rotate: -4deg;
	}

	.leaf:hover {
		border-radius: 50% 12% 50% 12% / 60% 14% 60% 14%;
		rotate: 3deg;
	}

	.arch {
		--ratio: 1;
		border-radius: 50% 50% 12% 12%;
		rotate: 3deg;
		padding-top: 10%;
	}

	.arch:hover {
		border-radius: 12% 12% 50% 50%;
		rotate: -3deg;
	}

	.pill {
		--ratio: 1.75;
		--shrink: 0.88;
		border-radius: 999px;
		rotate: -7deg;
	}

	.pill:hover {
		border-radius: 40px;
		rotate: 2deg;
	}

	.square {
		--ratio: 1;
		border-radius: 26%;
		rotate: 8deg;
	}

	.square:hover {
		border-radius: 50%;
		rotate: -4deg;
	}

	.drop {
		--ratio: 1;
		border-radius: 50% 6% 50% 50%;
		rotate: -3deg;
	}

	.drop:hover {
		border-radius: 50% 50% 50% 6%;
		rotate: 4deg;
	}

	.dome {
		--ratio: 1.45;
		--shrink: 0.82;
		border-radius: 50% 50% 14% 14% / 88% 88% 18% 18%;
		rotate: 2deg;
		padding-top: 7%;
	}

	.dome:hover {
		border-radius: 14% 14% 50% 50% / 18% 18% 88% 88%;
		rotate: -3deg;
	}

	strong {
		font-weight: 850;
		font-stretch: 112%;
		letter-spacing: -0.045em;
		font-size: calc(var(--big, var(--fit)) * var(--shrink, 1));
		line-height: 0.88;
		white-space: nowrap;
	}

	strong span {
		display: block;
	}

	small {
		font-size: var(--small, max(11.5px, 7cqw));
		font-weight: 650;
		line-height: 1.15;
		margin-top: 0.55em;
		max-width: 80%;
	}

	.sky {
		background: var(--sky);
		color: var(--sky-ink);
	}

	.red {
		background: var(--red);
		color: #fff4e6;
	}

	.amber {
		background: var(--amber);
		color: var(--amber-ink);
	}

	.lemon {
		background: var(--lemon);
		color: var(--lemon-ink);
	}

	.wine {
		background: var(--wine);
		color: var(--cream);
	}

	.cream {
		background: var(--cream);
		color: var(--ink);
	}
</style>
