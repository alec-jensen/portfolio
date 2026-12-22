<script lang="ts">
	import { onMount } from 'svelte';

	/** The name gives way under the cursor: letters thin out as it passes and swell back afterwards. */
	let heading: HTMLHeadingElement;

	onMount(() => {
		if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
		const letters = [...heading.querySelectorAll<HTMLElement>('i')].map((el) => ({
			el,
			now: 800,
			v: 0
		}));
		let pointer: { x: number; y: number } | null = null;
		let frame = 0;

		const busyHands = () => !!heading.closest('[data-holding]');
		const step = () => {
			let busy = false;
			const reach = heading.offsetHeight * 0.62;
			const boxes = letters.map(({ el }) => el.getBoundingClientRect());
			letters.forEach((l, i) => {
				const b = boxes[i];
				// Not while something is held: it has to meet the letters as they are.
				const near =
					pointer && !busyHands()
						? Math.max(
								0,
								1 -
									Math.hypot(pointer.x - b.left - b.width / 2, pointer.y - b.top - b.height / 2) /
										reach
							)
						: 0;
				const target = 800 - 390 * near * near * (3 - 2 * near);
				l.v = (l.v + (target - l.now) * 0.09) * 0.78;
				l.now += l.v;
				if (Math.abs(target - l.now) > 0.5 || Math.abs(l.v) > 0.5) busy = true;
				l.el.style.fontWeight = String(Math.round(Math.min(900, Math.max(400, l.now))));
			});
			frame = busy ? requestAnimationFrame(step) : 0;
		};
		const wake = () => (frame ||= requestAnimationFrame(step));
		const move = (e: PointerEvent) => {
			const b = heading.getBoundingClientRect();
			if (e.clientY > b.bottom + 200) pointer = null;
			else pointer = { x: e.clientX, y: e.clientY };
			wake();
		};
		const leave = () => {
			pointer = null;
			wake();
		};
		addEventListener('pointermove', move, { passive: true });
		document.addEventListener('pointerleave', leave);
		return () => {
			removeEventListener('pointermove', move);
			document.removeEventListener('pointerleave', leave);
			cancelAnimationFrame(frame);
		};
	});
</script>

<h1 bind:this={heading} aria-label="Alec Jensen">
	{#each ['Alec', 'Jensen'] as word (word)}
		<span aria-hidden="true"
			>{#each word as letter, i (i)}<i>{letter}</i>{/each}</span
		>
	{/each}
</h1>

<style>
	h1 {
		position: relative;
		z-index: 1;
		pointer-events: none;
		font-size: calc(var(--u) * 18.6);
		line-height: 0.8;
	}

	span {
		display: block;
		white-space: nowrap;
	}

	span + span {
		text-align: right;
	}

	i {
		display: inline-block;
		text-align: center;
		font-style: normal;
		user-select: none;
		-webkit-user-select: none;
	}

	@media (max-width: 860px) and (orientation: portrait) {
		h1 {
			font-size: calc(var(--u) * 23.4);
		}

		span + span {
			text-align: left;
		}
	}
</style>
