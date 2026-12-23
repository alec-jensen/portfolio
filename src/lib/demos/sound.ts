import { CRUISE } from './course';

/**
 * Sound effects. Nothing is downloaded until somebody turns them on. Files that only differ by a number, like
 * quack-1.mp3 and quack-2.mp3, take turns.
 */
const files = import.meta.glob<string>('../sounds/*.{mp3,wav,ogg,m4a}', {
	query: '?url',
	import: 'default',
	eager: true
});

const NAMES = {
	plop: 'plop',
	splash: 'splash',
	bonk: 'hit',
	grumble: 'grunt',
	steam: 'steam',
	quack: 'quack',
	angry: 'quack-angry',
	flap: 'fly-away',
	blip: 'blip',
	chime: 'goal',
	fanfare: 'fanfare',
	pop: 'pop',
	bin: 'trash-can',
	shuffle: 'whoosh',
	nope: 'uh-uh',
	siren: 'siren',
	fall: 'tower-fall',
	warning: 'warning',
	wind: 'wind'
};
export type Effect = keyof typeof NAMES;

/** Lengths of the loops. Each file goes on for a second more, so that it can go round without a gap. */
const LOOPS = { ambient: 24, motor: 5 };

const matching = (name: string) =>
	Object.keys(files).filter((path) => {
		const file = path.split('/').pop()!;
		return file.startsWith(name) && /^(-\d+)?\.\w+$/.test(file.slice(name.length));
	});

export class Sound {
	private on = false;
	private away = true;

	/** `only` limits what gets downloaded to these effects, without the loops. */
	constructor(private only?: Effect[]) {}

	private context?: AudioContext;
	private out?: GainNode;
	private buffers = new Map<string, AudioBuffer>();
	private last = new Map<Effect, number>();
	private motor?: { gain: GainNode; source: AudioBufferSourceNode };

	async set(on: boolean) {
		this.on = on;
		if (!on || this.context) return this.settle();
		const context = (this.context = new AudioContext());
		this.out = context.createGain();
		this.out.gain.value = 0.7;
		this.out.connect(context.destination);
		const wanted = this.only?.flatMap((e) => matching(NAMES[e])) ?? Object.keys(files);
		await Promise.all(
			wanted.map(async (path) => {
				try {
					const data = await (await fetch(files[path])).arrayBuffer();
					this.buffers.set(path, await context.decodeAudioData(data));
				} catch {
					// Then this one stays quiet.
				}
			})
		);
		this.loop('ambient', 0.16);
		this.motor = this.loop('motor', 0);
		this.settle();
	}

	/** Out of sight, nothing makes a sound. */
	pause(away: boolean) {
		this.away = away;
		this.settle();
	}

	private settle() {
		if (this.on && !this.away) this.context?.resume();
		else this.context?.suspend();
	}

	private loop(name: keyof typeof LOOPS, volume: number) {
		const buffer = this.buffers.get(matching(name)[0]);
		if (!buffer || !this.context) return;
		const source = this.context.createBufferSource();
		const gain = this.context.createGain();
		source.buffer = buffer;
		source.loop = true;
		source.loopStart = 0.2;
		source.loopEnd = LOOPS[name] + 0.2;
		gain.gain.value = volume;
		source.connect(gain).connect(this.out!);
		source.start();
		return { gain, source };
	}

	/** `gap` is the least time in seconds between two of the same, `delay` how long to wait with this one. */
	/** The parts to build something bigger out of an effect, or nothing while the sound is off. */
	voice(effect: Effect) {
		const { context, out } = this;
		const buffer = this.buffers.get(matching(NAMES[effect])[0]);
		if (!this.on || !context || !out || context.state !== 'running' || !buffer) return;
		return { context, out, buffer };
	}

	play(effect: Effect, volume = 1, pitch = 1, gap = 0.08, delay = 0) {
		const { context } = this;
		if (!this.on || !context || context.state !== 'running') return;
		if (context.currentTime - (this.last.get(effect) ?? -9) < gap) return;
		const names = matching(NAMES[effect]);
		const buffer = this.buffers.get(names[Math.floor(Math.random() * names.length)]);
		if (!buffer) return;
		this.last.set(effect, context.currentTime);
		const source = context.createBufferSource();
		const gain = context.createGain();
		source.buffer = buffer;
		source.playbackRate.value = pitch * (0.94 + Math.random() * 0.12);
		gain.gain.value = volume;
		source.connect(gain).connect(this.out!);
		source.start(context.currentTime + delay);
	}

	/** A plain tone, for things that want an exact pitch. */
	note(pitch: number, seconds: number, volume = 0.25) {
		const { context } = this;
		if (!this.on || !context || !this.out || context.state !== 'running') return;
		const now = context.currentTime;
		const tone = context.createOscillator();
		const gain = context.createGain();
		tone.type = 'triangle';
		tone.frequency.value = pitch;
		gain.gain.setValueAtTime(0, now);
		gain.gain.linearRampToValueAtTime(volume, now + 0.015);
		gain.gain.setValueAtTime(volume, now + seconds);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds + 0.12);
		tone.connect(gain).connect(this.out);
		tone.start(now);
		tone.stop(now + seconds + 0.15);
	}

	/** The motor hums higher and louder the faster it goes. */
	hum(speed: number) {
		if (!this.motor || !this.context) return;
		const now = this.context.currentTime;
		this.motor.gain.gain.setTargetAtTime(Math.min(1, speed / CRUISE) * 0.12, now, 0.15);
		this.motor.source.playbackRate.setTargetAtTime(0.8 + speed * 0.14, now, 0.15);
	}

	destroy() {
		this.context?.close();
	}
}
