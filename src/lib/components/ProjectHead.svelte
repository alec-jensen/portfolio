<script lang="ts">
	import type { Snippet } from 'svelte';
	import Blob, { type BlobProps } from './Blob.svelte';

	let {
		title,
		description,
		blob,
		links = [],
		children
	}: {
		title: string;
		description: string;
		blob: BlobProps;
		links?: { href: string; label: string }[];
		children: Snippet;
	} = $props();
</script>

<svelte:head>
	<title>{title} · Alec Jensen</title>
	<meta name="description" content={description} />
</svelte:head>

<div class="head">
	<h1 style:--fit="{Math.min(15.5, 128 / title.length)}vw">{title}</h1>
	<div class="row">
		<div
			><div class="lead">{@render children()}</div>
			{#if links.length}
				<p class="links">
					{#each links as { href, label }, i (href)}<a class="pill" class:line={i > 0} {href}
							>{label}</a
						>{/each}
				</p>
			{/if}
		</div>
		<div class="blob"><Blob {...blob} /></div>
	</div>
</div>

<style>
	.head {
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(40px, 5vw, 84px);
	}

	h1 {
		/* Long names get smaller type instead of breaking onto a second line. */
		font-size: min(var(--fit), 290px);
		line-height: 0.84;
		margin-left: -0.03em;
		overflow-wrap: anywhere;
	}

	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 30px clamp(30px, 5vw, 90px);
		margin-top: clamp(30px, 4vw, 60px);
	}

	.blob {
		flex: none;
		width: clamp(170px, 20vw, 370px);
		margin-right: clamp(0px, 2vw, 40px);
	}

	@media (max-width: 860px) {
		.row {
			flex-direction: column;
			align-items: stretch;
		}

		.blob {
			width: 52vw;
			align-self: flex-end;
		}
	}

	.lead {
		font-size: clamp(21px, 2vw, 30px);
		line-height: 1.38;
		font-weight: 520;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 34px;
	}
</style>
