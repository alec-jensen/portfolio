import { arm, audio } from '$lib/demos/audio.svelte';
import type { Sound } from '$lib/demos/sound';

let sound: Sound | undefined;

/** One quack, if the visitor has turned sound on. */
export async function quack() {
	arm();
	if (!audio.on) return;
	if (!sound) {
		const { Sound } = await import('$lib/demos/sound');
		sound = new Sound(['quack']);
		sound.pause(false);
		await sound.set(true);
	}
	sound.play('quack', 0.6);
}
