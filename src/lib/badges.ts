import type { BlobProps } from './components/Blob.svelte';

/** Every project has one shape, and it is the same one everywhere, because it travels from page to page. */
export const badges = {
	firescript: { shape: 'leaf', tone: 'lemon', big: ['No', 'linker'], small: 'or C compiler' },
	roboboat: { shape: 'circle', tone: 'red', big: ['9th'], small: 'of 27 in 2025' },
	rosman: { shape: 'arch', tone: 'sky', big: ['ROS 2'], small: 'in Docker' },
	sofar: { shape: 'leaf', tone: 'lemon', big: ['Paid', 'back'], small: 'matched for you' },
	'kidney-bot': { shape: 'dome', tone: 'red', big: ['Open', 'source'], small: 'Discord bot' },
	homelab: { shape: 'pill', tone: 'red', big: ['Self', 'hosted'] },
	hackathons: { shape: 'pill', tone: 'red', big: ['Beacon'], small: 'HackUTD 2026' }
} satisfies Record<string, BlobProps>;
