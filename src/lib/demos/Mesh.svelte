<script lang="ts">
	import { fade } from 'svelte/transition';
	import Change from '$lib/components/Change.svelte';
	import { arrive, leave } from '$lib/motion';
	import { onMount, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { arrowMove, clamp, svgPoint } from './drag';
	import { listen } from './audio.svelte';
	import { Sound } from './sound';
	import SoundButton from './SoundButton.svelte';
	import { gateway, inRange, relay, trail, type Copy, type Phone } from './mesh';

	const HOP = 520;
	const sound = new Sound(['blip', 'chime', 'pop', 'nope']);
	/** Two maps of the same network: left to right, or bottom to top when there is little width. */
	const maps = {
		wide: {
			W: 760,
			H: 430,
			range: 198,
			cover: 104,
			signal: [648, 128],
			phones: [
				[70, 232],
				[206, 118],
				[222, 326],
				[372, 214],
				[500, 96],
				[508, 336],
				[640, 204]
			]
		},
		narrow: {
			W: 340,
			H: 464,
			range: 140,
			cover: 86,
			signal: [170, 96],
			phones: [
				[170, 410],
				[68, 336],
				[272, 336],
				[170, 262],
				[68, 188],
				[272, 188],
				[170, 112]
			]
		}
	};
	const place0 = (m: typeof maps.wide) => ({
		phones: m.phones.map(([x, y]) => ({ x, y, on: true })),
		signal: { x: m.signal[0], y: m.signal[1] }
	});

	let width = $state(0);
	let narrow = $state(false);
	const map = $derived(maps[narrow ? 'narrow' : 'wide']);
	let phones = $state<Phone[]>(place0(maps.wide).phones);
	let signal = $state(place0(maps.wide).signal);
	let held = new SvelteMap<number, Copy>();
	let flying = $state<{ from: number; to: number }[]>([]);
	let delivered = $state<number[] | null>(null);
	let sent = $state(false);
	let waiting = $state(false);
	let moving = $state<number | null>(null);
	let svg: SVGSVGElement;
	let drag: {
		item: Phone | typeof signal;
		i: number;
		x: number;
		y: number;
		far: number;
		id: number;
	} | null = null;
	let timer = 0;
	/** Whether the delivered route still joined up when it was used. A carried message's does not. */
	let joined = false;

	const online = (p: Phone) => Math.hypot(p.x - signal.x, p.y - signal.y) <= map.cover;
	const links = $derived(
		phones.flatMap((a, i) =>
			phones.flatMap((b, j) =>
				j > i && a.on && b.on && inRange(a, b, map.range) ? [{ a, b, id: `${i}-${j}` }] : []
			)
		)
	);
	const route = $derived(
		(delivered ?? []).slice(1).map((to, i) => [phones[delivered![i]], phones[to]])
	);
	const hops = $derived((delivered?.length ?? 1) - 1);
	const carrying = $derived([...held.keys()].filter((i) => phones[i].on).length);

	/** The three things that happen to a message, and which one it has got to. */
	const steps = $derived([
		{ text: 'Someone with no signal sends an SOS', on: sent },
		{
			text: waiting
				? `${carrying} ${carrying === 1 ? 'phone holds' : 'phones hold'} it, waiting`
				: 'Phones nearby pass it on',
			on: sent && (waiting || held.size > 1 || !!delivered)
		},
		{
			text: !delivered
				? 'One with signal sends it out'
				: hops
					? `Delivered in ${hops} ${hops === 1 ? 'hop' : 'hops'}`
					: 'Delivered straight away',
			on: !!delivered
		}
	]);

	function later(ms: number, fn: () => void) {
		clearTimeout(timer);
		timer = window.setTimeout(fn, ms);
	}

	function clear() {
		clearTimeout(timer);
		held.clear();
		flying = [];
		delivered = null;
		sent = false;
		waiting = false;
	}

	function send() {
		clear();
		phones[0].on = true;
		held.set(0, { hops: 0, from: null });
		sent = true;
		sound.play('blip', 0.5, 0.8, 0.4);
		later(HOP * 0.7, pass);
	}

	const whole = (path: number[]) =>
		path.every(
			(id, i) => phones[id].on && (!i || inRange(phones[path[i - 1]], phones[id], map.range))
		) && online(phones[path[path.length - 1]]);

	function pass() {
		const end = gateway(phones, held, online);
		if (end !== null) {
			waiting = false;
			delivered = trail(held, end);
			joined = whole(delivered);
			sound.play('chime', 0.55, 1, 0.4);
			return;
		}
		const next = relay(phones, held, online, map.range);
		if (!next.size && !waiting) sound.play('nope', 0.3, 1, 3);
		waiting = !next.size;
		if (waiting) return;
		flying = [...next].map(([to, copy]) => ({ from: copy.from!, to }));
		later(HOP, () => {
			const before = held.size;
			// Somebody may have moved or been switched off while it was in the air.
			for (const [to, copy] of next) {
				const from = phones[copy.from!];
				if (phones[to].on && from.on && inRange(from, phones[to], map.range)) held.set(to, copy);
			}
			// Every hop sounds a little higher than the one before.
			const far = Math.max(...[...held.values()].map((c) => c.hops));
			if (held.size > before) sound.play('blip', 0.4, 1 + far * 0.12);
			flying = [];
			later(HOP * 0.35, pass);
		});
	}

	/** Something moved or switched off: carry on from wherever the message is. */
	function changed() {
		if (!sent || flying.length) return;
		if (!delivered) later(160, pass);
		// Send again, the other way round, if the route that was used comes apart.
		else if (!phones[delivered[delivered.length - 1]].on || (joined && !whole(delivered))) send();
	}

	function toggle(i: number) {
		if (!i) return send();
		// A phone that is switched off keeps what it was carrying.
		phones[i].on = !phones[i].on;
		sound.play('pop', 0.5, phones[i].on ? 1.15 : 0.85);
		changed();
	}

	function grab(e: PointerEvent, i: number) {
		if (e.button || drag) return;
		const item = i < 0 ? signal : phones[i];
		const p = svgPoint(svg, e);
		drag = { item, i, x: item.x - p.x, y: item.y - p.y, far: 0, id: e.pointerId };
		svg.setPointerCapture(e.pointerId);
	}

	function place(item: { x: number; y: number }, x: number, y: number) {
		// The signal area stays whole, and phones stay on the map.
		const [mx, my] = item === signal ? [map.cover, map.cover] : [30, 50];
		item.x = clamp(x, mx, map.W - mx);
		item.y = clamp(y, my, map.H - my);
		changed();
	}

	function move(e: PointerEvent) {
		if (e.pointerId !== drag?.id) return;
		const p = svgPoint(svg, e);
		drag.far = Math.max(
			drag.far,
			Math.hypot(p.x + drag.x - drag.item.x, p.y + drag.y - drag.item.y)
		);
		if (drag.far < 6) return;
		moving = drag.i;
		place(drag.item, p.x + drag.x, p.y + drag.y);
	}

	function drop(e: PointerEvent) {
		if (e.pointerId !== drag?.id) return;
		if (e.type === 'pointerup' && drag.i >= 0 && drag.far < 6) toggle(drag.i);
		drag = null;
		moving = null;
	}

	function keys(e: KeyboardEvent, i: number) {
		if (i >= 0 && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			toggle(i);
		}
		const item = i < 0 ? signal : phones[i];
		const d = arrowMove(e, 20);
		if (d) place(item, item.x + d.dx, item.y + d.dy);
	}

	$effect(() => {
		if (!width || width < 560 === narrow) return;
		untrack(() => {
			const again = sent;
			clear();
			narrow = width < 560;
			({ phones, signal } = place0(maps[narrow ? 'narrow' : 'wide']));
			if (again) send();
		});
	});

	onMount(() => {
		// A finger on something movable moves it. Anywhere else it scrolls the page.
		const hold = (e: TouchEvent) => {
			if ((e.target as Element).closest('.phone, .signal')) e.preventDefault();
		};
		svg.addEventListener('touchstart', hold, { passive: false });
		// Send the first one when somebody can actually see it.
		const seen = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				seen.disconnect();
				if (!sent) later(900, send);
			},
			{ threshold: 0.7 }
		);
		seen.observe(svg);
		const quiet = listen(sound, svg);
		return () => {
			quiet();
			svg.removeEventListener('touchstart', hold);
			seen.disconnect();
			clearTimeout(timer);
		};
	});
</script>

<div class="demo" bind:clientWidth={width}>
	<svg
		bind:this={svg}
		class:narrow
		viewBox="0 0 {map.W} {map.H}"
		role="group"
		aria-label="Phones on a map. Drag them, or tap one to switch it off."
		onpointermove={move}
		onpointerup={drop}
		onpointercancel={drop}
	>
		<g
			class="signal"
			role="button"
			tabindex="0"
			aria-label="The only place with cell signal. Arrow keys move it."
			transform="translate({signal.x} {signal.y})"
			onpointerdown={(e) => grab(e, -1)}
			onkeydown={(e) => keys(e, -1)}
		>
			<circle r={map.cover} />
			<text y={-map.cover + 28} text-anchor="middle">Cell signal</text>
		</g>

		{#if moving !== null && moving >= 0}
			<circle
				class="reach"
				transition:fade={{ duration: 200 }}
				cx={phones[moving].x}
				cy={phones[moving].y}
				r={map.range}
			/>
		{/if}
		{#each links as { a, b, id } (id)}
			<line class="link" transition:fade={{ duration: 220 }} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
		{/each}
		{#each route as [a, b], i (i)}
			<line
				class="route"
				out:fade={{ duration: 260 }}
				pathLength="1"
				style:animation-delay="{i * 130}ms"
				x1={a.x}
				y1={a.y}
				x2={b.x}
				y2={b.y}
			/>
		{/each}
		{#if delivered}
			{@const end = phones[delivered[delivered.length - 1]]}
			{#each [0, 1] as n (n)}
				<circle class="ping" style:animation-delay="{n * 260}ms" cx={end.x} cy={end.y} r="86" />
			{/each}
		{/if}

		{#each phones as p, i (i)}
			{@const has = held.has(i)}
			<g
				class={['phone', { off: !p.on, has, end: delivered?.at(-1) === i }]}
				role="button"
				tabindex="0"
				aria-label={i
					? `Phone ${i + 1}, ${p.on ? (has ? 'on, has the message' : 'on') : 'off'}`
					: 'Send an SOS from this phone'}
				transform="translate({p.x} {p.y})"
				onpointerdown={(e) => grab(e, i)}
				onkeydown={(e) => keys(e, i)}
			>
				<g class="body">
					<rect class="case" x="-27" y="-47" width="54" height="94" rx="13" />
					<rect class="screen" x="-22.5" y="-42.5" width="45" height="85" rx="9" />
					<rect class="case" x="-9" y="-44" width="18" height="8" rx="4" />
					<rect class="home" x="-10" y="35" width="20" height="3.500" rx="1.750" />
					{#if p.on}
						<g class={['bars', { full: online(p) }]}>
							{#each [0, 1, 2, 3] as n (n)}
								<rect
									x={-12 + n * 6.5}
									y={-23 - n * 3}
									width="4.500"
									height={4 + n * 3}
									rx="1.200"
								/>
							{/each}
						</g>
						{#if delivered?.at(-1) === i}<text
								class="says"
								in:arrive={{ y: 7, scale: 0.6 }}
								out:leave={{ y: -5, scale: 0.8, duration: 120 }}
								y="15"
								text-anchor="middle">Sent</text
							>
						{:else if has}<text
								class="says"
								in:arrive={{ y: 7, scale: 0.6 }}
								out:leave={{ y: -5, scale: 0.8, duration: 120 }}
								y="15"
								text-anchor="middle">SOS</text
							>
						{:else if !i}
							<circle class="sos" cy="10" r="18" transition:fade={{ duration: 180 }} />
							<text y="15.500" text-anchor="middle">SOS</text>
						{/if}
					{:else}<text
							class="says"
							in:arrive={{ y: 7, scale: 0.6 }}
							out:leave={{ y: -5, scale: 0.8, duration: 120 }}
							y="6"
							text-anchor="middle">off</text
						>{/if}
				</g>
				{#if !i}
					{@const side = p.x + 130 > map.W ? -1 : 1}
					<text
						class="who"
						x={narrow ? side * 37 : 0}
						y={narrow ? 6 : p.y + 76 > map.H ? -56 : 70}
						text-anchor={!narrow ? 'middle' : side > 0 ? 'start' : 'end'}>Needs help</text
					>
				{/if}
			</g>
		{/each}

		{#each flying as { from, to } (`${from}-${to}-${held.size}`)}
			<g
				class="note"
				out:fade={{ duration: 120 }}
				style:--x0="{phones[from].x}px"
				style:--y0="{phones[from].y}px"
				style:--x1="{phones[to].x}px"
				style:--y1="{phones[to].y}px"
				style:animation-duration="{HOP}ms"
			>
				<rect x="-25" y="-15" width="50" height="30" rx="15" />
				<text y="6" text-anchor="middle">SOS</text>
			</g>
		{/each}
	</svg>

	<SoundButton />

	<div class="side">
		<ol aria-live="polite">
			{#each steps as { text, on }, i (i)}
				<li class:on class:waiting={i === 1 && waiting}><Change {text} block /></li>
			{/each}
		</ol>
		<button class="pill" onclick={send}><Change text={sent ? 'Send another' : 'Send SOS'} /></button
		>
		<p>Drag phones or the signal. Tap a phone to switch it off.</p>
	</div>
</div>

<style>
	.demo {
		--sound-back: rgb(255 255 255 / 0.12);
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
		align-items: center;
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		overflow: hidden;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		/* Set here too, so the page does not move when the map is chosen. */
		aspect-ratio: 760 / 430;
		max-height: 440px;
		/* Swiping past still scrolls. Only the things you can move hold on to a finger. */
		touch-action: pan-y;
		user-select: none;
	}

	@container (width < 560px) {
		/* The empty corner below the phones. */
		.demo :global(.sound) {
			top: calc(min(100cqw, 290px) * 464 / 340 - 60px);
			left: 16px;
		}

		svg {
			aspect-ratio: 340 / 464;
			max-width: 290px;
			max-height: none;
			margin-inline: auto;
		}
	}

	.signal,
	.phone {
		cursor: grab;
		outline: none;
		touch-action: none;
	}

	.signal circle {
		fill: var(--sky);
		fill-opacity: 0.2;
		stroke: var(--sky);
		stroke-width: 3;
		stroke-dasharray: 2 11;
		stroke-linecap: round;
		transition: fill-opacity 0.2s;
	}

	.signal:hover circle,
	.signal:focus-visible circle {
		fill-opacity: 0.32;
	}

	.signal:focus-visible circle {
		stroke-dasharray: none;
	}

	text {
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.signal text {
		fill: var(--sky);
		font-size: 20px;
	}

	.reach {
		fill: currentColor;
		fill-opacity: 0.06;
		stroke: currentColor;
		stroke-opacity: 0.35;
		stroke-width: 2;
		stroke-dasharray: 1 9;
		stroke-linecap: round;
	}

	.link {
		stroke: currentColor;
		stroke-width: 3;
		stroke-dasharray: 1 9;
		stroke-linecap: round;
		opacity: 0.4;
	}

	.route {
		stroke: var(--amber);
		stroke-width: 9;
		stroke-linecap: round;
		stroke-dasharray: 1;
		animation: draw 0.35s both ease-out;
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 1;
			opacity: 0;
		}
	}

	.body {
		transition: scale 0.6s var(--spring);
	}

	.phone:hover .body,
	.phone:focus-visible .body {
		scale: 1.1;
	}

	.case {
		fill: var(--cream);
		transition:
			fill 0.3s,
			opacity 0.3s;
	}

	.phone:focus-visible .case {
		fill: var(--sky);
	}

	.screen {
		fill: #33424a;
		transition: fill 0.2s;
	}

	.has .screen {
		fill: var(--red);
	}

	.end .screen {
		fill: #3c9767;
	}

	.phone text {
		fill: #fff;
		font-size: 16.5px;
		pointer-events: none;
		transition:
			fill 0.3s,
			opacity 0.3s,
			font-size 0.3s;
	}

	.phone .who {
		fill: var(--cream);
		font-size: 18px;
		paint-order: stroke;
		stroke: var(--box);
		stroke-width: 5;
		stroke-linejoin: round;
	}

	.home {
		fill: #fff;
		opacity: 0.4;
		transition: opacity 0.3s;
	}

	.sos {
		fill: var(--red);
	}

	.off .home {
		opacity: 0;
	}

	.ping {
		fill: none;
		stroke: var(--sky);
		stroke-width: 4;
		opacity: 0;
		pointer-events: none;
		transform-box: fill-box;
		transform-origin: center;
		animation: ping 1s ease-out 2;
	}

	@keyframes ping {
		from {
			opacity: 0.9;
			scale: 0.3;
		}

		to {
			opacity: 0;
			scale: 1;
		}
	}

	.bars rect {
		fill: #fff;
		opacity: 0.32;
		transition: opacity 0.3s;
	}

	.bars.full rect {
		opacity: 1;
	}

	.off .case {
		fill: currentColor;
		opacity: 0.35;
	}

	.off .screen {
		fill: var(--box);
	}

	.phone.off:focus-visible .case {
		opacity: 1;
	}

	.phone.off text:not(.who) {
		fill: currentColor;
		opacity: 0.6;
		font-size: 15px;
	}

	.note {
		pointer-events: none;
		animation: fly both cubic-bezier(0.45, 0, 0.3, 1);
	}

	.note rect {
		fill: var(--red);
		stroke: var(--box);
		stroke-width: 4;
	}

	.note text {
		fill: #fff;
		font-size: 15px;
	}

	@keyframes fly {
		from {
			transform: translate(var(--x0), var(--y0)) scale(0.5);
		}

		50% {
			scale: 1.15;
		}

		to {
			transform: translate(var(--x1), var(--y1)) scale(0.7);
		}
	}

	.side {
		padding: clamp(20px, 2.4vw, 38px) clamp(20px, 2.8vw, 46px) clamp(20px, 2.4vw, 38px) 12px;
	}

	ol {
		counter-reset: step;
		display: grid;
		gap: 12px;
		margin-bottom: 26px;
	}

	li {
		counter-increment: step;
		display: flex;
		align-items: center;
		gap: 13px;
		font-size: clamp(17px, 1.35vw, 21px);
		font-weight: 650;
		line-height: 1.18;
		opacity: 0.55;
		transition: opacity 0.3s;
	}

	li::before {
		content: counter(step);
		flex: none;
		width: 1.9em;
		height: 1.9em;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.14);
		transition:
			background 0.3s,
			color 0.3s,
			border-radius 0.6s var(--spring);
	}

	.on {
		opacity: 1;
	}

	.on::before {
		background: var(--red);
		color: #fff4e6;
		border-radius: 32%;
	}

	.on:last-child::before {
		background: #3c9767;
	}

	.waiting::before {
		background: var(--amber);
		color: var(--amber-ink);
	}

	.side p {
		margin-top: 16px;
		font-size: 16px;
		opacity: 0.78;
	}

	@media (max-width: 860px) {
		.demo {
			grid-template-columns: minmax(0, 1fr);
		}

		.side {
			padding: 4px 20px 24px;
		}

		ol {
			gap: 8px;
			margin-bottom: 16px;
		}

		li {
			font-size: 16px;
			gap: 11px;
		}

		.side .pill {
			padding-block: 0.6em;
		}

		.side p {
			margin-top: 10px;
			font-size: 14px;
			line-height: 1.4;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.note,
		.ping {
			display: none;
		}
	}
</style>
