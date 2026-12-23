<script lang="ts">
	import Change from '$lib/components/Change.svelte';
	import { settled } from '$lib/pages';
	import { arrive, leave, still } from '$lib/motion';
	import { onMount } from 'svelte';
	import { arrowMove, clamp } from './drag';
	import {
		Boat,
		TOUCH,
		WORLD,
		inside,
		jostle,
		makeCourse,
		type Buoy,
		type Colour,
		type State,
		type Vec
	} from './course';
	import type { Box, CourseScene } from './scene';
	import { listen } from './audio.svelte';
	import { Sound } from './sound';
	import Loading from './Loading.svelte';
	import SoundButton from './SoundButton.svelte';

	type Tool = Colour | 'goal';
	const tools: { id: Tool; label: string }[] = [
		{ id: 'red', label: 'Red' },
		{ id: 'green', label: 'Green' },
		{ id: 'yellow', label: 'Yellow' },
		{ id: 'goal', label: 'Goal' }
	];
	const HOME = { x: 2.2, y: 8 };
	const MOST_BUOYS = 18;
	const MOST_GOALS = 5;

	let stage: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	/** The water has been drawn, so the pictures can fade in. */
	let lit = $state(false);
	let small: HTMLCanvasElement;
	let depth: HTMLCanvasElement;
	let chart: HTMLCanvasElement;
	let views: HTMLDivElement;
	let bar: HTMLDivElement;

	let tool = $state<Tool>('red');
	let boatState = $state<State>('waiting');
	let onMap = $state(0);
	let target = $state(0);
	let seconds = $state(0);
	let boxes = $state<Box[]>([]);
	let failed = $state(false);
	let cross = $state(false);
	let broken = $state(false);
	/** Too slow on this device: wait until somebody asks for it. */
	let asking = $state(false);
	let insisted = false;
	let run = () => {};
	let counts = $state({ buoys: 0, goals: 0 });

	let id = 0;
	let buoys: Buoy[] = [];
	let goals: Vec[] = [];
	let scene: CourseScene | undefined;
	const boat = new Boat(HOME);
	const sound = new Sound();
	let drag: { item: Vec; buoy?: Buoy; moved: boolean } | null = null;
	/** Something is being carried, and whether it is over the bin. */
	let carrying = $state(false);
	let over = $state(false);
	let bin: HTMLDivElement;
	let gulps = $state(0);
	let cursor: Vec | null = null;

	const status = $derived.by(() => {
		if (over) return 'Let go to bin it.';
		if (broken) return 'Look what you did.';
		if (cross) return 'Hey!';
		if (!counts.goals) return 'Add a goal first.';
		if (boatState === 'done') return `Done in ${Math.round(seconds)} seconds.`;
		if (boatState === 'blocked') return 'No way through. Move a buoy.';
		if (boatState === 'sailing') return `Heading for goal ${Math.min(target + 1, counts.goals)}.`;
		return 'Build a course';
	});

	function changed() {
		counts = { buoys: buoys.length, goals: goals.length };
		scene?.sync(buoys, goals, performance.now(), over && drag ? drag.item : null);
	}

	function set(course: [Colour, number, number][], points: [number, number][]) {
		scene?.stir();
		buoys = course.map(([colour, x, y]) => ({ id: id++, colour, x, y }));
		goals = points.map(([x, y]) => ({ x, y }));
		boat.reset();
		changed();
	}

	function shuffle() {
		sound.play('shuffle', 0.5);
		const course = makeCourse(HOME);
		set(
			course.buoys.map((b) => [b.colour, b.x, b.y]),
			course.goals.map((g) => [g.x, g.y])
		);
	}

	function clear() {
		if (counts.buoys || counts.goals) sound.play('bin', 0.6);
		set([], []);
	}

	/** The closest place on the course. */
	const fit = (p: Vec) => ({ x: clamp(p.x, 1, WORLD.w - 1), y: clamp(p.y, 1, WORLD.h - 1) });

	const near = (p: Vec, reach = 1.1) => {
		const buoy = buoys.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < reach);
		const goal = goals.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < reach);
		return buoy ? { item: buoy, buoy } : goal ? { item: goal } : null;
	};

	function put(at: Vec) {
		const p = fit(at);
		if (Math.hypot(p.x - boat.x, p.y - boat.y) < 1.7) return;
		if (tool === 'goal') {
			if (goals.length < MOST_GOALS) {
				goals.push(p);
				sound.play('pop', 0.5);
			}
		} else if (buoys.length < MOST_BUOYS) buoys.push({ id: id++, colour: tool, ...p });
		changed();
	}

	function take(hit: { item: Vec; buoy?: Buoy }) {
		if (hit.buoy) {
			boat.forget(hit.buoy.id);
			buoys = buoys.filter((b) => b !== hit.buoy);
		} else {
			const i = goals.indexOf(hit.item);
			goals.splice(i, 1);
			if (i < boat.target) boat.target--;
			boat.route = [];
		}
		changed();
	}

	function where(e: PointerEvent | Touch) {
		const r = canvas.getBoundingClientRect();
		return scene?.pick(
			((e.clientX - r.left) / r.width) * 2 - 1,
			1 - ((e.clientY - r.top) / r.height) * 2
		);
	}

	function down(e: PointerEvent) {
		scene?.stir();
		if (e.button) return;
		const p = where(e);
		const hit = p && near(p);
		if (!hit) return;
		drag = { ...hit, moved: false };
		canvas.setPointerCapture(e.pointerId);
	}

	function move(e: PointerEvent) {
		if (e.pointerType === 'mouse') {
			const r = canvas.getBoundingClientRect();
			if (!drag)
				scene?.setLean(
					((e.clientX - r.left) / r.width) * 2 - 1,
					((e.clientY - r.top) / r.height) * 2 - 1
				);
			const p = where(e);
			scene?.setCursor(drag || !p ? null : fit(p));
			canvas.style.cursor = drag ? 'grabbing' : p && near(p) ? 'grab' : 'copy';
		}
		const p = drag && where(e);
		if (!drag || !p) return;
		if (Math.hypot(p.x - drag.item.x, p.y - drag.item.y) > 0.35) drag.moved = true;
		if (!drag.moved) return;
		if (!carrying) sound.play('pop', 0.5);
		carrying = true;
		const r = bin.getBoundingClientRect();
		over =
			e.clientX > r.left - 14 &&
			e.clientX < r.right + 14 &&
			e.clientY > r.top - 14 &&
			e.clientY < r.bottom + 14;
		const from = { x: drag.item.x, y: drag.item.y };
		Object.assign(drag.item, over ? p : fit(p));
		if (drag.buoy && !over) shove(drag.buoy, inside(from) ? from : fit(from));
		if (drag.buoy) boat.forget(drag.buoy.id);
		else boat.route = [];
		changed();
	}

	/** The buoys that were being pushed a moment ago, so that a knock is heard once and not all the way. */
	let pushed = new Set<number>();

	function shove(held: Buoy, from: Vec) {
		const moved = jostle(buoys, held, from);
		for (const b of moved) {
			boat.forget(b.id);
			if (!pushed.has(b.id)) sound.play('bonk', 0.3, 1.5);
			if (Math.hypot(b.x - boat.x, b.y - boat.y) < TOUCH) {
				boat.bump({ x: b.x, y: b.y });
				scene?.knock(b, performance.now());
			}
		}
		pushed = new Set(moved.map((b) => b.id));
	}

	/** Where the buoy in hand was a frame ago, so that a quick swipe can't pass straight through the boat. */
	let was: Vec | null = null;

	function hit(held: Buoy) {
		const from = was ?? held;
		const dx = held.x - from.x;
		const dy = held.y - from.y;
		const along = ((boat.x - from.x) * dx + (boat.y - from.y) * dy) / (dx * dx + dy * dy || 1);
		const k = clamp(along, 0, 1);
		const at = { x: from.x + dx * k, y: from.y + dy * k };
		if (Math.hypot(at.x - boat.x, at.y - boat.y) < TOUCH) {
			boat.bump(at);
			scene?.knock(at, performance.now());
		}
		was = { x: held.x, y: held.y };
	}

	function up() {
		was = null;
		pushed.clear();
		if (drag && over) {
			const gone = drag;
			over = false;
			take(gone);
			gulps++;
			sound.play('bin', 0.7);
		} else if (carrying) sound.play('plop', 0.6);
		carrying = over = false;
	}

	/** `click` fires after a tap but not after a scroll, so swiping past never drops a buoy. */
	function click(e: MouseEvent) {
		const held = drag;
		drag = null;
		if (held) return;
		const p = where(e as PointerEvent);
		if (p && !scene?.poke(p, boat)) put(p);
	}

	function keys(e: KeyboardEvent) {
		scene?.stir();
		const d = arrowMove(e, 0.75);
		if (d) {
			cursor ??= { x: WORLD.w / 2, y: WORLD.h / 2 };
			cursor = {
				x: clamp(cursor.x + d.dx, 1, WORLD.w - 1),
				y: clamp(cursor.y + d.dy, 1, WORLD.h - 1)
			};
			scene?.setCursor(cursor);
		} else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
			e.preventDefault();
			const hit = near(cursor);
			if (hit) take(hit);
			else put(cursor);
		}
	}

	onMount(() => {
		/** The course goes where the panels leave room. */
		const fill = () => {
			const all = stage.getBoundingClientRect();
			const side = views.getBoundingClientRect();
			const low = bar.getBoundingClientRect();
			const narrow = side.width > all.width * 0.6;
			const edge = narrow ? 14 : 30;
			scene?.resize(all.width, all.height, {
				top: narrow ? side.bottom - all.top + 16 : edge,
				right: narrow ? edge : all.right - side.left + 12,
				bottom: low.top < all.bottom - 4 ? all.bottom - low.top + 14 : edge,
				left: edge
			});
		};
		const quiet = listen(sound, stage);
		const secret = (e: Event) => {
			if ((e as CustomEvent<string>).detail === 'nessie' && scene?.surface()) e.preventDefault();
		};
		window.addEventListener('secret', secret);
		let frame = 0;
		let last = 0;
		let gone = false;
		let visible = false;
		let loading = false;

		// The middle one of the latest frame times, so that a rough start doesn't count but a slow device shows
		// within a few seconds. The first frames compile shaders and are left out.
		let skip = 10;
		let recent: number[] = [];
		const judge = (ms: number) => {
			if (insisted || ms > 1500 || skip-- > 0) return;
			recent.push(ms);
			if (recent.length > 40) recent.shift();
			const middle = (of: number[]) => of.toSorted((a, b) => a - b)[of.length >> 1];
			const latest = recent.slice(-24);
			// Phones that save power run at 30 a second on purpose, so that has to pass.
			if (latest.length === 24 && middle(latest) > 42) {
				// Fewer pixels may be all it takes.
				if (!scene!.lighten()) return void (asking = true);
				recent = [];
				skip = 10;
			} else if (recent.length === 40 && middle(recent) > 24 && scene!.lighten()) {
				recent = [];
				skip = 4;
			}
		};

		const tick = (now: number) => {
			judge(now - last);
			if (asking) return void (frame = 0);
			frame = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const afloat = over ? buoys.filter((b) => b !== drag?.item) : buoys;
			// Small steps, so a slow frame can't carry the boat into anything.
			for (let left = dt; left > 0; left -= 1 / 60)
				boat.step(Math.min(left, 1 / 60), afloat, goals);
			const held = carrying && !over ? (drag?.buoy ?? null) : null;
			if (held) hit(held);
			boxes = scene!.draw(boat, afloat, goals, held, now, dt);
			if (cross !== boat.anger > 0) cross = boat.anger > 0;
			if (broken !== boat.broken > 0) broken = boat.broken > 0;
			if (boatState !== boat.state) {
				boatState = boat.state;
				if (boatState === 'blocked') sound.play('nope', 0.35, 1, 1);
			}
			if (onMap !== boat.known.size) onMap = boat.known.size;
			if (target !== boat.target) target = boat.target;
			seconds = boat.time;
		};
		const wake = () => {
			if (!scene || frame || !visible || document.hidden || asking) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};

		// three.js is a big download, so it waits until somebody is about to see it.
		const load = async () => {
			if (loading) return;
			// No graphics card to speak of: ask before downloading anything.
			const gl = (failIfMajorPerformanceCaveat: boolean) =>
				document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat });
			/** Browsers only allow a few of these at a time, so it goes right back. */
			const has = (caveat: boolean) => {
				const context = gl(caveat);
				context?.getExtension('WEBGL_lose_context')?.loseContext();
				return !!context;
			};
			if (!insisted && !has(true) && has(false)) return void (asking = true);
			loading = true;
			// Building it stops everything else for a moment, so not while the page is still arriving.
			await settled();
			if (gone) return;
			try {
				const [{ CourseScene }, { MapView }] = await Promise.all([
					import('./scene'),
					import('./map')
				]);
				await document.fonts.ready;
				if (gone) return;
				scene = new CourseScene(
					canvas,
					small.getContext('2d')!,
					depth.getContext('2d')!,
					sound,
					new MapView(chart.getContext('2d')!)
				);
				fill();
				shuffle();
				wake();
				lit = true;
				// Off it goes, once somebody has had a look at the course.
				if (!still())
					setTimeout(() => {
						if (!gone && !drag && boat.state === 'waiting' && goals.length) boat.go();
					}, 1400);
			} catch {
				failed = true;
			}
		};
		run = () => {
			insisted = true;
			asking = false;
			load();
			wake();
		};
		const sight = new IntersectionObserver(
			([e]) => {
				visible = e.isIntersecting;
				if (visible) load();
				wake();
			},
			{ rootMargin: '300px' }
		);
		sight.observe(stage);
		const size = new ResizeObserver(() => fill());
		size.observe(stage);
		document.addEventListener('visibilitychange', wake);
		// A finger on a buoy moves it. A finger anywhere else scrolls the page.
		const touch = (e: TouchEvent) => {
			const p = where(e.touches[0]);
			if (p && near(p)) e.preventDefault();
		};
		canvas.addEventListener('touchstart', touch, { passive: false });
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			sight.disconnect();
			size.disconnect();
			document.removeEventListener('visibilitychange', wake);
			const last = scene;
			settled().then(() => last?.destroy());
			quiet();
			window.removeEventListener('secret', secret);
		};
	});
</script>

<div class={['demo', { lit }]}>
	<div class="stage" bind:this={stage}>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<canvas
			class="world"
			bind:this={canvas}
			tabindex="0"
			role="application"
			aria-label="A small course on the water. Move with the arrow keys and press Enter to place or remove something."
			onpointerdown={down}
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
			onpointerleave={() => {
				scene?.setLean(0, 0);
				scene?.setCursor(null);
			}}
			onclick={click}
			onkeydown={keys}
		></canvas>
		{#if !lit && !failed && !asking}<Loading />{/if}
		{#if failed}<p class="failed">This needs WebGL, which your browser has switched off.</p>{/if}
		{#if asking}
			<div
				class="ask"
				in:arrive={{ y: 40, scale: 0.8 }}
				out:leave
				role="group"
				aria-labelledby="ask-title"
			>
				<h3 id="ask-title">Run demo?</h3>
				<p>It may not perform well on your device.</p>
				<button class="pill go" onclick={() => run()}>Run it</button>
			</div>
		{/if}
	</div>

	<SoundButton />

	<div
		class={['bin', { open: carrying, over }]}
		bind:this={bin}
		style:--gulp={gulps % 2 ? 'gulp-a' : gulps ? 'gulp-b' : 'none'}
		aria-hidden="true"
	>
		<i class="lid"></i><i class="can"></i>
	</div>

	<div class="views" bind:this={views}>
		<div class="view eye">
			<canvas bind:this={small} width="480" height="300" aria-hidden="true"></canvas>
			{#each boxes as b (b.id)}
				<div
					class="box"
					in:arrive={{ y: 0, scale: 1.5, duration: 260 }}
					out:leave={{ y: 0, scale: 1, duration: 120 }}
					style:left="{b.x * 100}%"
					style:top="{b.y * 100}%"
					style:width="{b.w * 100}%"
					style:height="{b.h * 100}%"
				>
					<span>{b.colour} {b.metres.toFixed(1)} m</span>
				</div>
			{/each}
			<p>Camera</p>
		</div>
		<div class="view depth">
			<canvas bind:this={depth} width="480" height="300" aria-hidden="true"></canvas>
			<p>LiDAR</p>
			<span class="scale"><i></i>11 m</span>
		</div>
		<div class="view depth">
			<canvas bind:this={chart} width="480" height="300" aria-hidden="true"></canvas>
			<p>Map</p>
		</div>
	</div>

	<div class="bar" bind:this={bar} inert={asking}>
		<div class="tools" role="radiogroup" aria-label="What to place">
			{#each tools as { id: value, label } (value)}
				<label class={value}>
					<input type="radio" name="course-tool" {value} bind:group={tool} />
					<i></i>{label}
				</label>
			{/each}
		</div>
		<p class="status" aria-live="polite">
			<Change text={status} />
			<small>
				<Change
					text={boatState === 'waiting'
						? 'Click the water to place buoys and drag to move them.'
						: `${onMap} of ${counts.buoys} buoys on its map`}
					y={8}
				/>
			</small>
		</p>
		<div class="buttons">
			<button class="clear" disabled={!counts.buoys && !counts.goals} onclick={clear}>Clear</button>
			<button class="pill line" onclick={shuffle}>Shuffle</button>
			<button
				class="pill go"
				disabled={!counts.goals}
				onclick={() => {
					scene?.stir();
					boat.go();
				}}>Navigate</button
			>
		</div>
	</div>
</div>

<style>
	.demo {
		background: var(--box);
		color: var(--box-text);
		border-radius: var(--radius-in);
		overflow: hidden;
	}

	.demo {
		position: relative;
		background: #3c9bbd;
	}

	.stage {
		position: relative;
		width: 100%;
		height: clamp(520px, 50vw, 720px);
	}

	.views {
		position: absolute;
		top: 18px;
		right: 18px;
		width: clamp(150px, 18%, 262px);
		display: grid;
		gap: 10px;
		pointer-events: none;
	}

	.bar {
		position: absolute;
		left: 18px;
		right: 18px;
		bottom: 18px;
		background: var(--box);
		border-radius: 28px;
	}

	/* A bin. The lid lifts when you pick something up. */
	.bin {
		position: absolute;
		left: 26px;
		bottom: 132px;
		width: 62px;
		height: 72px;
		pointer-events: none;
		transition: scale 0.6s var(--spring);
		animation: var(--gulp) 0.6s var(--spring);
	}

	.lid,
	.can {
		position: absolute;
		background: var(--cream);
		border: 4px solid #16252b;
		transition:
			background 0.15s,
			rotate 0.6s var(--spring),
			translate 0.6s var(--spring);
	}

	.lid {
		left: 0;
		right: 0;
		top: 8px;
		height: 14px;
		border-radius: 8px;
		transform-origin: 8% 100%;
	}

	.lid::before {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 100%;
		width: 20px;
		height: 9px;
		margin-left: -14px;
		border: 4px solid #16252b;
		border-bottom: 0;
		border-radius: 8px 8px 0 0;
		background: inherit;
	}

	.can {
		left: 6px;
		right: 6px;
		top: 22px;
		bottom: 0;
		border-radius: 3px 3px 14px 14px;
		background-image: linear-gradient(
			90deg,
			transparent 24%,
			#16252b 24% 32%,
			transparent 32% 46%,
			#16252b 46% 54%,
			transparent 54% 68%,
			#16252b 68% 76%,
			transparent 76%
		);
		background-size: 100% 58%;
		background-position: 0 50%;
		background-repeat: no-repeat;
	}

	.open {
		scale: 1.16;
	}

	.open .lid {
		rotate: -28deg;
		translate: -3px -4px;
	}

	.over {
		scale: 1.42;
	}

	.over .lid {
		rotate: -62deg;
		translate: -7px -8px;
	}

	.over .lid,
	.over .can {
		background-color: var(--red);
	}

	@keyframes -global-gulp-a {
		30% {
			scale: 1.3 0.72;
		}

		60% {
			scale: 0.88 1.2;
		}
	}

	@keyframes -global-gulp-b {
		30% {
			scale: 1.3 0.72;
		}

		60% {
			scale: 0.88 1.2;
		}
	}

	.world {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: pan-y;
		user-select: none;
	}

	.world,
	.view canvas {
		opacity: 0;
		transition: opacity 0.9s;
	}

	.lit .world,
	.lit .view canvas {
		opacity: 1;
	}

	.world:focus-visible {
		outline-offset: -8px;
		border-radius: var(--radius-in);
	}

	.view {
		position: relative;
		aspect-ratio: 1.6;
		border-radius: 22px;
		border: 4px solid var(--box);
		overflow: hidden;
		background: #d9f1fa;
	}

	.depth {
		background: #0b1417;
	}

	.ask {
		/* Centered without translate, which the way in and out needs. */
		position: absolute;
		inset: 0;
		margin: auto;
		height: fit-content;
		z-index: 3;
		display: grid;
		justify-items: center;
		gap: 10px;
		width: min(340px, 84%);
		padding: 30px 26px 28px;
		border-radius: 34px;
		background: var(--box);
		color: var(--box-text);
		text-align: center;

		h3 {
			margin: 0;
			font-size: 34px;
			font-weight: 850;
			line-height: 1;
		}

		p {
			margin: 0 0 8px;
			font-size: 16px;
		}
	}

	.scale {
		position: absolute;
		top: 9px;
		right: 11px;
		display: flex;
		align-items: center;
		gap: 6px;
		color: #e6f2f4;
		font-size: 11px;
		font-weight: 600;
		line-height: 1;

		i {
			width: 52px;
			height: 6px;
			border-radius: 3px;
			background: linear-gradient(90deg, #ff5c40, #ffb82e, #d9ed52, #45cc94, #59adfa);
		}
	}

	.view canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.view p {
		position: absolute;
		left: 0;
		bottom: 0;
		padding: 7px 12px 6px 13px;
		border-top-right-radius: 12px;
		background: var(--box);
		color: var(--box-text);
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
	}

	.box {
		position: absolute;
		border: 2.5px solid var(--red);
		border-radius: 5px;
	}

	.box span {
		position: absolute;
		left: -2.5px;
		bottom: 100%;
		background: var(--red);
		color: #fff4e6;
		font-size: 11px;
		font-weight: 700;
		line-height: 1;
		padding: 3px 5px;
		border-radius: 5px 5px 5px 0;
		white-space: nowrap;
	}

	.failed {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		text-align: center;
		font-weight: 650;
	}

	.bar {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 16px clamp(18px, 2.4vw, 36px);
		padding: 13px 15px;
	}

	.tools {
		display: flex;
		gap: 4px;
		background: rgba(255, 255, 255, 0.09);
		border-radius: 99px;
		padding: 5px;
	}

	.tools label {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 9px 15px 9px 11px;
		border-radius: 99px;
		font-size: 16px;
		font-weight: 650;
		line-height: 1.1;
		cursor: pointer;
		transition:
			background 0.25s,
			color 0.25s,
			border-radius 0.5s var(--spring);
	}

	.tools input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}

	.tools label:has(:checked) {
		background: var(--cream);
		color: var(--ink);
		border-radius: 15px;
	}

	.tools label:has(:focus-visible) {
		outline: 3px solid var(--amber);
		outline-offset: 2px;
	}

	.tools i {
		width: 17px;
		height: 17px;
		border-radius: 50%;
		background: var(--c);
	}

	.red {
		--c: #e0452f;
	}

	.green {
		--c: #3fa36c;
	}

	.yellow {
		--c: #f4bd3b;
	}

	.goal i {
		background: none;
		border: 5px solid var(--amber);
	}

	.status {
		font-weight: 750;
		font-size: clamp(18px, 1.6vw, 25px);
		line-height: 1.15;
		letter-spacing: -0.015em;
		max-width: none;
	}

	.status small {
		display: block;
		font-size: 15px;
		font-weight: 450;
		letter-spacing: 0;
		opacity: 0.78;
		margin-top: 4px;
	}

	.buttons {
		display: flex;
		gap: 8px;
	}

	.clear {
		padding: 0.8em 0.9em;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.2;
		opacity: 0.75;
		cursor: pointer;
		text-decoration: underline transparent;
		text-underline-offset: 0.25em;
		transition:
			opacity 0.25s,
			text-decoration-color 0.25s;
	}

	.clear:hover {
		opacity: 1;
		text-decoration-color: currentColor;
	}

	.clear:disabled {
		opacity: 0.35;
		text-decoration-color: transparent;
		cursor: default;
	}

	.go {
		background: var(--amber);
		color: var(--amber-ink);
	}

	.go:disabled {
		opacity: 0.4;
		cursor: default;
	}

	@media (max-width: 1000px) {
		.bar {
			position: static;
			border-radius: 0;
			grid-template-columns: 1fr auto;
			padding: 18px;
		}

		.tools {
			grid-column: 1 / -1;
			justify-self: start;
		}

		.bin {
			bottom: auto;
			top: calc(clamp(520px, 50vw, 720px) - 92px);
			left: 18px;
		}
	}

	@media (max-width: 620px) {
		.stage {
			height: 560px;
		}

		.views {
			left: 12px;
			right: 12px;
			top: 12px;
			width: auto;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 6px;
		}

		.view {
			border-width: 3px;
			border-radius: 15px;
		}

		.view p {
			padding: 6px 9px 5px 10px;
			font-size: 11px;
		}

		.scale {
			display: none;
		}

		.demo > :global(.sound) {
			top: 510px;
			left: auto;
			right: 14px;
		}

		.bin {
			top: 474px;
			left: 14px;
		}

		.bar {
			grid-template-columns: minmax(0, 1fr);
		}

		.tools {
			justify-self: stretch;
			justify-content: space-between;
			border-radius: 24px;
		}

		.tools label {
			flex-direction: column;
			gap: 5px;
			font-size: 14px;
			padding: 9px clamp(5px, 3.3vw, 13px);
			border-radius: 18px;
		}

		.box span {
			display: none;
		}

		.buttons .pill {
			flex: 1 1 0;
			min-width: 0;
			padding-inline: 0.4em;
		}
	}
</style>
