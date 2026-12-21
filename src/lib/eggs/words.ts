/** What the hidden words do. Only downloaded once somebody has typed one. */
import { audio } from '$lib/demos/audio.svelte';
import { eggs, find, say } from './found.svelte';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const blobs = () => [...document.querySelectorAll<HTMLElement>('.blob')];

/** ... --- ... in units: how long it is on, and how long it waits after that. */
const MORSE = [1, 1, 1, 1, 1, 3, 3, 1, 3, 1, 3, 3, 1, 1, 1, 1, 1, 4];
const UNIT = 110;

function sos() {
	const total = MORSE.reduce((a, b) => a + b) * UNIT;
	const frames: Keyframe[] = [];
	const context = audio.on ? new AudioContext() : null;
	let at = 0;
	MORSE.forEach((units, i) => {
		const on = i % 2 === 0;
		const from = at;
		at += units * UNIT;
		const scale = on ? 1.14 : 1;
		frames.push({ scale, offset: Math.min(1, (from + 25) / total) }, { scale, offset: at / total });
		if (!on || !context) return;
		const tone = context.createOscillator();
		const gain = context.createGain();
		tone.frequency.value = 620;
		gain.gain.setValueAtTime(0, from / 1000);
		gain.gain.linearRampToValueAtTime(0.12, from / 1000 + 0.01);
		gain.gain.setValueAtTime(0.12, at / 1000 - 0.01);
		gain.gain.linearRampToValueAtTime(0, at / 1000);
		tone.connect(gain).connect(context.destination);
		tone.start(from / 1000);
		tone.stop(at / 1000);
	});
	if (context) setTimeout(() => context.close(), total + 300);
	if (calm()) return say('... --- ...');
	const shown = blobs();
	for (const el of shown.length ? shown : document.querySelectorAll('h1'))
		el.animate(frames, { duration: total });
}

function roll() {
	const main = document.querySelector('main')!;
	if (calm()) return say('Picture a barrel roll.');
	const middle = innerHeight / 2 - main.getBoundingClientRect().top;
	main.style.transformOrigin = `50% ${middle}px`;
	main.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
		duration: 1500,
		easing: 'cubic-bezier(.6,0,.2,1)'
	}).onfinish = () => (main.style.transformOrigin = '');
}

const TONES = ['sky', 'red', 'amber', 'lemon', 'cream'];
const SHAPES = ['50%', '26%', '50% 6% 50% 50%', '12% 50%', '50% 50% 12% 12%'];

export function party() {
	if (calm()) return say('Party!');
	for (let i = 0; i < 80; i++) {
		const bit = document.createElement('i');
		const size = 12 + Math.random() * 34;
		bit.setAttribute('aria-hidden', 'true');
		bit.style.cssText = `position:fixed;z-index:20;pointer-events:none;top:${-size}px;left:${Math.random() * 100}vw;width:${size}px;height:${size}px;border-radius:${SHAPES[i % 5]};background:var(--${TONES[i % TONES.length]})`;
		document.body.append(bit);
		const sway = (Math.random() - 0.5) * 260;
		bit.animate(
			[
				{ transform: 'none' },
				{
					transform: `translate(${sway}px, ${innerHeight + size * 2}px) rotate(${Math.random() * 1400 - 700}deg)`
				}
			],
			{
				duration: 2200 + Math.random() * 2200,
				delay: Math.random() * 900,
				easing: 'cubic-bezier(.3,.1,.7,1)',
				fill: 'backwards'
			}
		).onfinish = () => bit.remove();
	}
}

async function ping() {
	const from = performance.now();
	try {
		await fetch('/favicon.svg', { cache: 'no-store' });
		const ms = (performance.now() - from).toFixed(1);
		say(`64 bytes from ${location.hostname}: icmp_seq=1 ttl=64 time=${ms} ms`);
	} catch {
		say('Request timeout for icmp_seq 1');
	}
}

/** Returns false for a word that does nothing. */
export function run(word: string) {
	switch (word) {
		case 'sos':
			sos();
			break;
		case 'duck':
			if (eggs.ducks.length < 12)
				eggs.ducks.push({ id: Math.random(), size: 70 + Math.random() * 60 });
			break;
		case 'gravity':
			if (calm() || !blobs().length) say('Everything is already on the floor here.');
			else for (const b of blobs()) b.dispatchEvent(new Event('fall'));
			break;
		case 'roll':
			roll();
			break;
		case 'debug':
			document.documentElement.classList.toggle('debug');
			break;
		case 'party':
			party();
			break;
		case 'sudo':
			say('visitor is not in the sudoers file. This incident will be reported.');
			break;
		case 'ping':
			ping();
			break;
		case 'coffee':
			say('418 I’m a teapot');
			break;
		case 'vim':
			eggs.vim = true;
			return true;
		case 'nessie':
			// The water answers, if there is any on the page.
			if (window.dispatchEvent(new CustomEvent('secret', { detail: word, cancelable: true })))
				say('Not here. Try somewhere with water.');
			return true;
		default:
			return false;
	}
	find(word);
	return true;
}
