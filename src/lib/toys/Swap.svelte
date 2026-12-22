<script lang="ts">
	import { arrive, leave } from '$lib/motion';
	import { onMount } from 'svelte';
	import Blob, { type BlobProps } from '$lib/components/Blob.svelte';
	import { listen } from '$lib/demos/audio.svelte';
	import { Sound } from '$lib/demos/sound';
	import SoundButton from '$lib/demos/SoundButton.svelte';

	/** Pick something you use now, and see what could take its place. */
	const swaps: {
		from: string;
		to: string;
		how: string;
		look: Pick<BlobProps, 'shape' | 'tone'>;
	}[] = [
		{
			from: 'Google Drive',
			to: 'Nextcloud',
			how: 'Nextcloud syncs your files and also handles calendars and contacts.',
			look: { shape: 'leaf', tone: 'sky' }
		},
		{
			from: 'Google Photos',
			to: 'Memories',
			how: 'Memories runs inside Nextcloud, and adding Recognize lets you search by face.',
			look: { shape: 'circle', tone: 'lemon' }
		},
		{
			from: 'Gmail',
			to: 'mailcow',
			how: 'mailcow is a full mail server with webmail that runs on your own domain.',
			look: { shape: 'drop', tone: 'red' }
		},
		{
			from: 'A VPN service',
			to: 'NetBird',
			how: 'NetBird lets you reach your own apps from anywhere without making them public.',
			look: { shape: 'arch', tone: 'amber' }
		},
		{
			from: 'A password for each app',
			to: 'authentik',
			how: 'authentik is one login for everything you host, with passkeys and 2FA.',
			look: { shape: 'circle', tone: 'amber' }
		},
		{
			from: 'SSH and docker ps',
			to: 'Portainer',
			how: 'Portainer shows all of your containers and their logs in one place.',
			look: { shape: 'square', tone: 'sky' }
		},
		{
			from: 'No monitoring',
			to: 'Beszel',
			how: 'Beszel gives you graphs and alerts for all of your machines.',
			look: { shape: 'dome', tone: 'red' }
		}
	];

	let picked = $state(0);
	const now = $derived(swaps[picked]);

	const sound = new Sound(['pop', 'plop']);
	let root: HTMLElement;
	onMount(() => listen(sound, root));

	function pick() {
		sound.play('pop', 0.4);
		sound.play('plop', 0.5, 1, 0, 0.14);
	}
</script>

<div class="swap" bind:this={root}>
	<fieldset>
		<legend>Instead of</legend>
		{#each swaps as { from }, i (from)}
			<label>
				<input type="radio" name="swap" value={i} bind:group={picked} onchange={pick} />
				<span>{from}</span>
			</label>
		{/each}
		<div class="switch"><SoundButton inline /></div>
	</fieldset>
	<div class="answer" aria-live="polite">
		{#each [now] as shown (shown.to)}
			<div class="one" out:leave={{ y: 0, scale: 0.7, turn: 12 }}>
				<div class="shape"><Blob {...shown.look} big={[shown.to]} /></div>
				<p in:arrive={{ delay: 120 }}>{shown.how}</p>
			</div>
		{/each}
	</div>
</div>

<style>
	.swap {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: 28px clamp(24px, 4vw, 70px);
		padding: clamp(24px, 3vw, 48px);
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		float: left;
		width: 100%;
		margin-bottom: 10px;
		padding: 0;
		font-size: clamp(24px, 2.2vw, 36px);
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	label span {
		display: block;
		padding: 0.6em 1.15em 0.65em;
		border-radius: 99px;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
		font-weight: 650;
		line-height: 1.2;
		transition:
			color 0.25s,
			background-color 0.25s,
			border-radius 0.6s var(--spring);
	}

	label:hover span {
		border-radius: 14px;
	}

	input:checked + span {
		border-radius: 14px;
		background: var(--cream);
		color: var(--ink);
	}

	input:focus-visible + span {
		outline: 3px solid var(--cream);
		outline-offset: 3px;
	}

	.switch {
		width: 100%;
		margin-top: 12px;
	}

	.one {
		grid-area: 1 / 1;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 22px;
	}

	.answer {
		display: grid;
		min-height: clamp(300px, 27vw, 440px);
		text-align: center;
	}

	.shape {
		width: clamp(190px, 19vw, 320px);
		animation: in 0.8s var(--spring);
	}

	@keyframes in {
		from {
			scale: 0.3;
			rotate: -40deg;
		}
	}

	.answer p {
		max-width: 22em;
		min-height: 2.9em;
	}

	@media (max-width: 860px) {
		.swap {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
