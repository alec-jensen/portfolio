<script lang="ts">
	import { onMount } from 'svelte';
	import Change from '$lib/components/Change.svelte';
	import { settled } from '$lib/pages';
	import { still } from '$lib/motion';
	import { listen } from './audio.svelte';
	import { LEAVES, Town, dice, type Happening, type Person, type Tower } from './beacon';
	import { clamp } from './drag';
	import { Backdrop, Siren } from './siren';
	import { Sound } from './sound';
	import Loading from './Loading.svelte';
	import SoundButton from './SoundButton.svelte';
	import type { TownView } from './town';

	const SEED = 11;
	const sound = new Sound([
		'blip',
		'chime',
		'pop',
		'plop',
		'fall',
		'fanfare',
		'siren',
		'warning',
		'wind'
	]);

	let canvas: HTMLCanvasElement;
	let stage: HTMLElement;
	let town: Town;
	let view: TownView | undefined;
	let phones = $state(0);
	let hops = $state<number | null>(null);
	let lit = $state(false);
	/** The scene is there. `lit` also goes off for a moment when it starts over. */
	let ready = $state(false);
	let failed = $state(false);

	/** What just happened, for the line under the town. */
	let part = $state<
		'calm' | 'storm' | 'down' | 'hurt' | 'spread' | 'sent' | 'truck' | 'there' | 'free'
	>('calm');
	let fallen = $state(0);
	/** Whether it was the firehouse that got the message. */
	let house = $state(true);
	const status = $derived.by(() => {
		const way = hops ? `${hops} ${hops === 1 ? 'hop' : 'hops'}` : '';
		if (part === 'calm') return 'Everyone has a signal';
		if (part === 'storm') return 'A tornado hits the town';
		if (part === 'down')
			return fallen === 1 ? 'It takes out a cell tower' : 'The last tower lands on someone';
		if (part === 'hurt') return 'Someone is hurt';
		if (part === 'spread')
			return `${phones} ${phones === 1 ? 'phone has' : 'phones have'} the message`;
		if (part === 'sent')
			return `${house ? 'The firehouse has it' : 'A tower has it'}${way && `, after ${way}`}`;
		if (part === 'truck') return 'A firetruck is on the way';
		if (part === 'there') return way ? `Help arrived after ${way}` : 'Help arrived';
		return 'Click a person to send an SOS';
	});

	/** And why. */
	const why = $derived(
		{
			calm: 'Every call and text in this town goes through these cell towers, which works well until something happens to them.',
			storm:
				'You can’t always rely on the cell network in a disaster, because the towers are out in the same storm as everyone else.',
			down: 'Without the towers nobody in the dark part of town can call for help, right when they’re most likely to need it.',
			hurt: 'They can still send an SOS, because with Beacon the phones around them become the network.',
			spread:
				'The SOS moves over Bluetooth to every phone in range, and keeps going as people walk past each other.',
			sent: 'It took whichever connection was nearest, and a confirmation is on its way back so that they know somebody is coming.',
			truck:
				'The SOS says where they are and what kind of emergency it is, so the crew knows where to go.',
			there:
				'The SOS got to the firehouse from phone to phone, without a single tower. The yellow lines show where people carried it, and the dots show where it was passed on.',
			free: 'Their phone will pass it to the people around them until it reaches the firehouse or a tower that works.'
		}[part]
	);

	let drag: { it: Person | Tower; x: number; y: number; far: number; id: number } | null = null;
	let wake = () => {};
	let siren: Siren | undefined;
	let wind: Backdrop | undefined;
	let warning: Backdrop | undefined;
	const backdrop = (effect: 'wind' | 'warning') => {
		const voice = sound.voice(effect);
		return voice && new Backdrop(voice.context, voice.buffer, voice.out, effect === 'wind');
	};
	/** The wind is loudest when the tornado is right there. */
	function storm() {
		const { gloom, storm: spot, focus } = town;
		if (gloom < 0.03) {
			wind?.end(1.5);
			warning?.end(1.5);
			wind = warning = undefined;
			return;
		}
		wind ??= backdrop('wind');
		if (part === 'storm') warning ??= backdrop('warning');
		const far = spot ? Math.hypot(spot.x - focus.x, spot.y - focus.y) : 1e4;
		wind?.level(Math.min(1, gloom * 1.6) * (0.42 + 0.7 / (1 + (far / 260) ** 2)));
		warning?.level(gloom * 0.95);
	}

	const hush = () => {
		wind?.end(0.3);
		warning?.end(0.3);
		wind = warning = undefined;
		siren?.cut();
		siren = undefined;
	};

	/** It starts while the door of the firehouse is still opening. */
	function cry() {
		const { truck, sender, done } = town;
		if (!sender || done < LEAVES - 0.9) return;
		if (truck && truck.there >= 0) return siren?.stop();
		if (!siren) {
			const voice = sound.voice('siren');
			if (!voice) return;
			siren = new Siren(voice.context, voice.buffer, voice.out);
		}
		const { x, y } = truck ?? town.parked;
		const far = Math.hypot(x - sender.x, y - sender.y);
		siren.move(far, (x - sender.x) / 520);
	}

	const where = (e: { clientX: number; clientY: number }, high?: number) => {
		const r = canvas.getBoundingClientRect();
		const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
		const ny = 1 - ((e.clientY - r.top) / r.height) * 2;
		const p = view?.pick(nx, ny, high) ?? { x: -999, y: -999 };
		// A fingertip, in the town's own units.
		return { ...p, tip: (24 / r.width) * town.w };
	};

	function find(e: { clientX: number; clientY: number }) {
		let best: Person | Tower | null = null;
		const p = where(e);
		let near = Math.max(27, p.tip);
		for (const one of town.people) {
			const d = Math.hypot(one.x - p.x, one.y - p.y);
			if (d < near) [near, best] = [d, one];
		}
		if (best) return best;
		// A tower is tall: anywhere along it will do.
		for (const t of town.towers)
			for (const high of t.up ? [0, 0.8, 1.6, 2.4, 3.2, 4] : [0.2]) {
				const q = where(e, high);
				const along = t.up
					? 0
					: Math.max(0, Math.min(125, (q.x - t.x) * t.falls.x + (q.y - t.y) * t.falls.y));
				if (Math.hypot(t.x + t.falls.x * along - q.x, t.y + t.falls.y * along - q.y) < 24) return t;
			}
		return null;
	}

	function heard(all: Happening[]) {
		for (const h of all) {
			if (h.kind === 'ring') view?.ring(h.at);
			else if (h.kind === 'pass') sound.play('blip', 0.35, 0.9 + h.hops * 0.12, 0.05);
			else if (h.kind === 'sent') {
				house = town.goal === town.house;
				// The firehouse is one of the phones, more or less, and a tower is not.
				hops = town.route.length - (house ? 0 : 1);
				part = 'sent';
				sound.play('chime', 0.55);
			} else if (h.kind === 'storm') part = 'storm';
			else if (h.kind === 'down') {
				part = 'down';
				fallen++;
				sound.play('fall', 0.75);
			} else if (h.kind === 'hurt') {
				part = 'hurt';
				phones = 1;
				hops = null;
				sound.play('blip', 0.5, 0.7);
			} else {
				part = 'there';
				sound.play('fanfare', 0.4);
			}
		}
		if (all.length) phones = town.carriers.length;
		if (part === 'hurt' && phones > 1) part = 'spread';
		if (part === 'sent' && town.truck) {
			part = 'truck';
		}
	}

	/** Without motion: straight to how it ends. */
	function skip() {
		for (let i = 0; i < 12000 && !(town.truck && town.truck.there > 1); i++)
			heard(town.step(1 / 60));
		view?.draw(0, 9);
	}

	function start() {
		if (!view) return;
		hush();
		town.start();
		part = 'calm';
		fallen = 0;
		phones = 0;
		hops = null;
		if (still()) skip();
		else wake();
	}

	/** Everybody goes back to their place while nobody can see it. */
	function again() {
		if (still()) return start();
		lit = false;
		setTimeout(() => {
			start();
			lit = true;
		}, 320);
	}

	function send(p: Person) {
		hush();
		town.send(p);
		heard([{ kind: 'hurt', who: p }]);
		if (still()) skip();
		else wake();
	}

	/** Breaks a tower, or fixes it. */
	function flip(t: Tower) {
		town.clock = -1;
		town.toggle(t);
		sound.play(t.up ? 'pop' : 'fall', t.up ? 0.5 : 0.75);
		if (!town.sender) part = 'free';
		if (still()) skip();
	}

	function down(e: PointerEvent) {
		if (drag || e.button || !view) return;
		const p = where(e);
		const it = find(e);
		if (!it) return;
		const at = it;
		drag = { it, x: at.x - p.x, y: at.y - p.y, far: 0, id: e.pointerId };
		canvas.setPointerCapture(e.pointerId);
	}

	function move(e: PointerEvent) {
		if (!town || !view) return;
		const p = where(e);
		if (drag?.id !== e.pointerId) {
			if (drag || e.pointerType !== 'mouse') return;
			view.near = find(e);
			canvas.style.cursor = view.near ? 'grab' : '';
			return;
		}
		const { it } = drag;
		const at = it;
		const x = p.x + drag.x;
		const y = p.y + drag.y;
		if (!drag.far && Math.hypot(x - at.x, y - at.y) < p.tip * 0.35) return;
		if (!drag.far) sound.play('pop', 0.4);
		drag.far = 1;
		canvas.style.cursor = 'grabbing';
		if ('up' in it) place(it, x, y);
		else {
			it.held = true;
			it.x = clamp(x, 14, town.w - 14);
			it.y = clamp(y, 14, town.h - 14);
		}
	}

	function up(e: PointerEvent) {
		if (drag?.id !== e.pointerId) return;
		const { it, far } = drag;
		drag = null;
		canvas.style.cursor = '';
		if (!('up' in it) && it.held) town.drop(it);
		if (far) sound.play('plop', 0.4);
		else if (e.type === 'pointerup') {
			if ('up' in it) flip(it);
			else send(it);
		}
		if (still()) view?.draw(0, 9);
	}

	function place(t: Tower, x: number, y: number) {
		t.x = clamp(x, 40, town.w - 40);
		t.y = clamp(y, 40, town.h - 40);
	}

	function keys(e: KeyboardEvent) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		again();
	}

	onMount(() => {
		let frame = 0;
		let last = 0;
		let seen = false;
		let started = false;
		let width = 0;
		let first = 0;

		let height = 0;
		let loading = false;
		let gone = false;
		let View: typeof TownView | undefined;
		let slow = 0;

		const tick = (now: number) => {
			const ms = now - last;
			const dt = Math.min(0.05, ms / 1000);
			last = now;
			// A few slow frames in a row, and not just one hiccup.
			slow = ms > 26 && ms < 400 ? slow + 1 : Math.max(0, slow - 2);
			if (slow > 40) view?.lighten();
			heard(town.step(dt));
			cry();
			storm();
			view?.draw(now / 1000, dt);
			frame = seen && !document.hidden ? requestAnimationFrame(tick) : 0;
		};
		wake = () => {
			if (frame || !seen || document.hidden || !view || still()) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const fit = () => {
			const now = stage.clientWidth;
			if (!View || !now) return;
			const cols = Math.max(3, Math.min(7, Math.round(now / 158)));
			const rows = cols < 5 ? 4 : 3;
			if (town?.cols !== cols || !view) {
				view?.destroy();
				town = new Town(cols, rows, dice(SEED));
				view = new View(canvas, town, SEED);
				width = 0;
				drag = null;
				phones = 0;
				hops = null;
				part = 'calm';
				if (started) start();
			}
			if (now === width && stage.clientHeight === height) return;
			width = now;
			height = stage.clientHeight;
			view.size(width, height);
			view.draw(0, 0);
			lit = ready = true;
			wake();
		};
		// three.js is a big download, so it waits until somebody is about to see it.
		const load = async () => {
			if (loading) return;
			loading = true;
			// Building it stops everything else for a moment, so not while the page is still arriving.
			await settled();
			if (gone) return;
			try {
				[{ TownView: View }] = await Promise.all([import('./town'), document.fonts.ready]);
				if (gone) return;
				fit();
				begin();
			} catch {
				failed = true;
			}
		};
		const begin = () => {
			if (!full || !view || started) return;
			started = true;
			first = window.setTimeout(() => !town.sender && start(), 500);
		};
		let full = false;
		const size = new ResizeObserver(fit);
		size.observe(stage);
		const ahead = new IntersectionObserver(([e]) => e.isIntersecting && load(), {
			rootMargin: '500px'
		});
		ahead.observe(stage);
		const sight = new IntersectionObserver(
			([e]) => {
				seen = e.isIntersecting;
				full = e.intersectionRatio > 0.6;
				wake();
				begin();
			},
			{ threshold: [0, 0.65] }
		);
		sight.observe(stage);
		document.addEventListener('visibilitychange', wake);
		// A finger on a person or the tower moves it. Anywhere else it scrolls the page.
		const touch = (e: TouchEvent) => {
			if (view && find(e.touches[0])) e.preventDefault();
		};
		canvas.addEventListener('touchstart', touch, { passive: false });
		const quiet = listen(sound, stage);
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			ahead.disconnect();
			hush();
			const last = view;
			settled().then(() => last?.destroy());
			clearTimeout(first);
			size.disconnect();
			sight.disconnect();
			document.removeEventListener('visibilitychange', wake);
			canvas.removeEventListener('touchstart', touch);
			quiet();
		};
	});
</script>

<div class="demo" data-center>
	<div class={['stage', { lit }]} bind:this={stage}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<canvas
			bind:this={canvas}
			tabindex="0"
			role="application"
			aria-label="A town seen from above. A tornado takes down the cell towers, somebody gets hurt, and their SOS travels from phone to phone until it reaches the firehouse, which sends a firetruck. Enter starts it again."
			onpointerdown={down}
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
			onpointerleave={() => view && (view.near = null)}
			onkeydown={keys}
		></canvas>
		{#if !ready && !failed}<Loading />{/if}
		{#if failed}<p class="failed">This needs WebGL, which your browser has switched off.</p>{/if}
	</div>
	<div class="bar">
		<p aria-live="polite">
			<strong><Change text={status} /></strong>
			<span><Change text={why} y={6} block /></span>
		</p>
		<div class="buttons">
			<SoundButton inline />
			<button class="pill" onclick={again}>Start over</button>
		</div>
		<p class="hint">
			Click a person to send an SOS from them, or a tower to break or fix it. You can drag both.
		</p>
	</div>
</div>

<style>
	.demo {
		overflow: hidden;
		border-radius: var(--radius-in);
		background: #0b1e26;
		color: var(--cream);
	}

	.stage {
		position: relative;
		/* So that nothing moves when the size of the town is worked out. */
		aspect-ratio: 2.1;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.3s;
		touch-action: pan-y;
		user-select: none;
	}

	.failed {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 20px;
		text-align: center;
	}

	.lit canvas {
		opacity: 1;
	}

	canvas:focus-visible {
		outline-offset: -6px;
	}

	.bar {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 10px 30px;
		padding: 20px 22px 20px clamp(20px, 2.2vw, 34px);
	}

	.bar strong {
		display: block;
		font-size: clamp(20px, 1.8vw, 27px);
		font-weight: 750;
		line-height: 1.2;
	}

	.bar span {
		display: block;
		/* Room for the longest one, so that nothing below it moves. */
		min-height: 2.8em;
		max-width: 44em;
		margin-top: 5px;
		font-size: 17px;
		line-height: 1.4;
	}

	.bar .hint {
		grid-column: 1 / -1;
		max-width: none;
		font-size: 15px;
		line-height: 1.35;
		opacity: 0.65;
	}

	.buttons {
		flex: none;
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.pill {
		background: var(--red);
		color: #fff4e6;
	}

	@media (max-width: 620px) {
		.stage {
			aspect-ratio: 0.8;
		}

		.bar {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
			padding: 16px;
		}

		.bar span {
			min-height: 5.6em;
			font-size: 16px;
		}

		.buttons {
			justify-content: space-between;
		}
	}
</style>
