/**
 * A mechanical siren that comes closer. The recording winds up for seven seconds and then coasts down for nine, so the
 * first half plays while the truck is driving and the second half when it pulls up.
 */
const PEAK = 7.1;
/** A stretch near the top that can go round for as long as the drive takes. */
const ROUND = [5.4, 6.9];
/** Its pitch in hertz at each second on the way up, and on the way down. */
const UP = [720, 860, 950, 1000, 1040, 1065, 1085, 1095];
const DOWN = [1095, 1005, 905, 830, 765, 705, 655, 615, 580];

export class Siren {
	private up: AudioBufferSourceNode;
	private down?: AudioBufferSourceNode;
	private started: number;
	private dull: BiquadFilterNode;
	private near: GainNode;
	private wet: GainNode;
	private pan: StereoPannerNode;
	private all: GainNode;

	constructor(
		private context: AudioContext,
		private buffer: AudioBuffer,
		out: AudioNode
	) {
		const c = context;
		this.dull = new BiquadFilterNode(c, { type: 'lowpass', frequency: 700 });
		this.near = new GainNode(c, { gain: 0 });
		this.pan = new StereoPannerNode(c);
		this.all = new GainNode(c, { gain: 1 });
		this.wet = new GainNode(c, { gain: 0.8 });
		this.dull.connect(this.near).connect(this.pan).connect(this.all).connect(out);

		// Echoes off the buildings, each one duller than the one before.
		const echo = new DelayNode(c, { delayTime: 0.27, maxDelayTime: 1 });
		const again = new GainNode(c, { gain: 0.42 });
		const soft = new BiquadFilterNode(c, { type: 'lowpass', frequency: 1500 });
		const echoes = new GainNode(c, { gain: 0.38 });
		this.pan.connect(echo).connect(soft).connect(again).connect(echo);
		soft.connect(echoes).connect(this.all);

		// The street itself: noise that dies away is all that a reverb needs.
		const long = 2.6;
		const room = c.createBuffer(2, long * c.sampleRate, c.sampleRate);
		for (const side of [0, 1]) {
			const data = room.getChannelData(side);
			for (let i = 0; i < data.length; i++)
				data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2;
		}
		const reverb = new ConvolverNode(c, { buffer: room });
		this.pan.connect(reverb).connect(this.wet).connect(this.all);

		this.up = new AudioBufferSourceNode(c, {
			buffer,
			loop: true,
			loopStart: ROUND[0],
			loopEnd: ROUND[1]
		});
		this.up.connect(this.dull);
		this.up.start();
		this.started = c.currentTime;
	}

	/** `far` is how far the truck is from whoever hears it, and `side` goes from -1 on the left to 1 on the right. */
	move(far: number, side: number) {
		const now = this.context.currentTime;
		const close = 1 / (1 + (far / 210) ** 1.7);
		this.near.gain.setTargetAtTime(0.05 + 0.95 * close, now, 0.09);
		this.dull.frequency.setTargetAtTime(900 + 8000 * close, now, 0.09);
		// From far away there is more of the street in it than of the siren.
		this.wet.gain.setTargetAtTime(1.1 - 0.75 * close, now, 0.12);
		this.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, side)), now, 0.1);
	}

	/** The motor is switched off, and it coasts down from the pitch it has reached. */
	stop() {
		if (this.down) return;
		const now = this.context.currentTime;
		const at = Math.min(UP.length - 1, now - this.started);
		const i = Math.floor(at);
		const pitch = UP[i] + ((UP[i + 1] ?? UP[i]) - UP[i]) * (at - i);
		const j = Math.max(
			1,
			DOWN.findIndex((p) => p <= pitch)
		);
		const k = (DOWN[j - 1] - pitch) / (DOWN[j - 1] - DOWN[j]);
		const { context, buffer, dull } = this;
		const fade = (from: AudioNode, a: number, b: number) => {
			const gain = new GainNode(context, { gain: a });
			gain.gain.setValueAtTime(a, now);
			gain.gain.linearRampToValueAtTime(b, now + 0.12);
			from.connect(gain).connect(dull);
		};
		this.down = new AudioBufferSourceNode(context, { buffer });
		fade(this.down, 0, 1);
		this.down.start(now, PEAK + Math.max(0, j - 1 + k));
		this.up.disconnect();
		fade(this.up, 1, 0);
		this.up.stop(now + 0.15);
		this.all.gain.setValueAtTime(1, now + 1);
		this.all.gain.linearRampToValueAtTime(0, now + 8);
		this.drop(9000);
	}

	/** Gone at once, for when the story starts over. */
	cut() {
		const now = this.context.currentTime;
		this.all.gain.cancelScheduledValues(now);
		this.all.gain.setTargetAtTime(0, now, 0.08);
		this.drop(700);
	}

	private drop(ms: number) {
		setTimeout(() => {
			this.all.disconnect();
			for (const source of [this.up, this.down])
				try {
					source?.stop();
				} catch {
					// It never got to start.
				}
		}, ms);
	}
}

/** Something in the background that swells and dies down. */
export class Backdrop {
	private source: AudioBufferSourceNode;
	private gain: GainNode;

	constructor(
		private context: AudioContext,
		buffer: AudioBuffer,
		out: AudioNode,
		loop: boolean
	) {
		// An mp3 has a little silence at both ends, which would be heard every time round.
		this.source = new AudioBufferSourceNode(context, {
			buffer,
			loop,
			loopStart: 0.08,
			loopEnd: buffer.duration - 0.08
		});
		this.gain = new GainNode(context, { gain: 0 });
		this.source.connect(this.gain).connect(out);
		this.source.start();
	}

	level(volume: number) {
		this.gain.gain.setTargetAtTime(volume, this.context.currentTime, 0.25);
	}

	end(seconds = 0.6) {
		const now = this.context.currentTime;
		this.gain.gain.cancelScheduledValues(now);
		this.gain.gain.setTargetAtTime(0, now, seconds / 3);
		this.source.stop(now + seconds * 2);
	}
}
