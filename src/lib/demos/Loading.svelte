<script lang="ts">
	import { fade } from 'svelte/transition';
	import RubberDuck from '$lib/eggs/RubberDuck.svelte';
	import { still } from '$lib/motion';

	/**
	 * Fills a demo until its 3D scene is ready. Building the scene keeps the page busy, so everything here moves with
	 * `translate` and `rotate` on whole elements, which carries on regardless.
	 */
</script>

<div
	class="loading"
	role="status"
	aria-label="Loading the demo"
	out:fade={{ duration: still() ? 0 : 450 }}
>
	<i class="wave far"></i>
	<span class="duck"><RubberDuck /></span>
	<i class="wave"></i>
	<i class="wave near"></i>
</div>

<style>
	.loading {
		--tall: clamp(84px, 11vw, 150px);
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background: #aae2ef;
		pointer-events: none;
	}

	/* One wave is 240px wide, and the strip moves along by exactly one. */
	.wave {
		position: absolute;
		inset: calc(50% + var(--tall) * 0.12) 0 0 -240px;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='44'%3E%3Cpath d='M0 22Q60 2 120 22T240 22V44H0Z' fill='%2369b1c9'/%3E%3Cpath d='M-9 19L0 22Q60 2 120 22T240 22L249 25' fill='none' stroke='%2316252b' stroke-width='5'/%3E%3C/svg%3E")
				0 0 / 240px 44px repeat-x,
			linear-gradient(#69b1c9, #69b1c9) 0 43px / 100% 100% no-repeat;
		animation: along 3.2s linear infinite;
	}

	.far {
		top: calc(50% - var(--tall) * 0.12);
		filter: brightness(1.22);
		animation-duration: 5.4s;
		animation-direction: reverse;
	}

	.near {
		top: calc(50% + var(--tall) * 0.72);
		filter: brightness(0.86);
		animation-duration: 2.3s;
	}

	@keyframes along {
		to {
			translate: 240px 0;
		}
	}

	.duck {
		position: absolute;
		top: calc(50% - var(--tall) * 0.52);
		left: calc(50% - var(--tall) * 0.6);
		width: calc(var(--tall) * 1.2);
		animation: bob 1.6s ease-in-out infinite alternate;
	}

	@keyframes bob {
		from {
			translate: 0 -7%;
			rotate: -7deg;
		}
		to {
			translate: 0 7%;
			rotate: 6deg;
		}
	}
</style>
