import { flushSync } from 'svelte';
import type { Sound } from './sound';

/** One switch for every demo. Browsers stay silent until the first click or key, so `ready` waits for that. */
export const audio = $state({ on: false, ready: false });

export function switchSound(on: boolean) {
	audio.on = on;
	audio.ready = true;
	document.cookie = `sound=${on ? 'on' : 'off'}; path=/; max-age=31536000; samesite=lax`;
	// Some browsers only allow sound to start inside the click itself.
	flushSync();
}

let armed = false;
/** Reads the remembered choice, and waits for the first click or key. */
export function arm() {
	if (armed) return;
	armed = true;
	audio.on = /(^|; )sound=on(;|$)/.test(document.cookie);
	const wake = () => {
		window.removeEventListener('click', wake);
		window.removeEventListener('keydown', wake);
		audio.ready = true;
		flushSync();
	};
	window.addEventListener('click', wake);
	window.addEventListener('keydown', wake);
}

/** Connects a demo to the switch, and keeps it quiet whenever it is not on screen. Call it from onMount. */
export function listen(sound: Sound, stage: Element) {
	arm();
	let seen = false;
	const settle = () => sound.pause(document.hidden || !seen);
	const sight = new IntersectionObserver(
		([e]) => {
			seen = e.isIntersecting;
			settle();
		},
		{ threshold: 0.35 }
	);
	sight.observe(stage);
	document.addEventListener('visibilitychange', settle);
	const stop = $effect.root(() => {
		$effect(() => {
			sound.set(audio.on && audio.ready);
		});
	});
	return () => {
		document.removeEventListener('visibilitychange', settle);
		sight.disconnect();
		stop();
		sound.destroy();
	};
}
