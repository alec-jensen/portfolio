<script lang="ts">
	// There can be several ducks on a page, and each needs its own clip paths.
	const id = $props.id();

	const BODY =
		'M58 52C47 43 47 22 59 12C70 3 89 4 96 17C102 28 100 42 92 50C105 53 113 62 111 73C108 89 90 95 62 95C30 95 11 86 8 66C6 57 6 49 10 47C15 45 19 57 33 59C43 60 54 58 58 52Z';
	const WING = 'M30 65C42 57 66 58 74 68C78 79 65 87 52 85Q45 87 42 80Q34 81 34 74Q28 72 30 65Z';
</script>

<svg viewBox="0 0 120 100" aria-hidden="true">
	<clipPath id="{id}-body"><path d={BODY} /></clipPath>
	<clipPath id="{id}-wing"><path d={WING} /></clipPath>

	<g clip-path="url(#{id}-body)">
		<path d={BODY} fill="#ffc62e" />
		<!-- Shade under the belly and the chin, light on top of the head and the tail. -->
		<path d="M0 72C22 86 52 90 78 86S108 74 120 62V100H0Z" fill="#ee9c17" />
		<path d="M57 49Q72 61 92 49Q80 54 70 53Z" fill="#ee9c17" />
		<path d="M57 32C56 17 68 8 82 9C71 13 64 21 63 34Q61 39 57 32Z" fill="#ffe680" />
		<path d="M10 51Q17 63 32 64Q18 66 11 61Z" fill="#ffe680" />
		<path d="M94 58Q107 62 108 73Q102 64 92 62Z" fill="#ffe680" />
	</g>
	<path class="line" d={BODY} fill="none" />

	<g clip-path="url(#{id}-wing)">
		<path d={WING} fill="#ffd54a" />
		<path d="M24 74Q50 84 80 70V95H24Z" fill="#ee9c17" />
		<path d="M36 65Q50 60 64 64Q50 64 40 69Z" fill="#ffe680" />
	</g>
	<path class="line thin" d={WING} fill="none" />

	<!-- Beak: the lower half first, so the mouth line is the edge of the upper one. -->
	<path
		class="line thin"
		d="M94 38C102 42 110 40 113 40C112 49 101 51 93 46C90 43 91 40 94 38Z"
		fill="#d9421c"
	/>
	<path
		class="line thin"
		d="M94 27C105 24 117 30 117 36C117 42 104 43 95 40C90 37 90 30 94 27Z"
		fill="#f7641f"
	/>
	<path d="M100 30q7-1 11 3" fill="none" stroke="#ff9a52" stroke-width="3" stroke-linecap="round" />

	<circle class="line thin" cx="80" cy="26" r="9" fill="#fdfaf2" />
	<circle cx="82.5" cy="27" r="5.2" fill="#16252b" />
	<circle cx="84.5" cy="24.8" r="1.9" fill="#fdfaf2" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		overflow: visible;
	}

	.line {
		stroke: #16252b;
		stroke-width: 4.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.thin {
		stroke-width: 3.5;
	}
</style>
