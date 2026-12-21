<script lang="ts">
	import { flip } from 'svelte/animate';
	import Change from '$lib/components/Change.svelte';
	import Count from '$lib/components/Count.svelte';
	import { arrive, follow, leave, shuffle } from '$lib/motion';
	import { onMount, untrack } from 'svelte';
	import { listen } from './audio.svelte';
	import { Sound } from './sound';
	import SoundButton from './SoundButton.svelte';
	import { ALERT, ON_GUARD, ago, score, type Newcomer } from './suspect';

	/** Make up an account, and see what the bot would think of it. */
	const STAFF = 'harborlight';
	const AGES = [
		600,
		5 * 3600,
		3 * 86400,
		20 * 86400,
		60 * 86400,
		200 * 86400,
		1000 * 86400,
		2300 * 86400
	];

	const calm: Newcomer = {
		username: 'quiet_otter',
		displayName: true,
		avatar: 'still',
		age: AGES[6],
		joins: 1,
		sameAvatar: 0,
		booster: false,
		flagged: false,
		link: false,
		everyone: false
	};
	const people: { name: string; who: Newcomer }[] = [
		{ name: 'A regular', who: calm },
		{
			name: 'An impostor',
			// The first a is Cyrillic.
			who: { ...calm, username: 'hаrborlight', age: AGES[3], avatar: 'still' }
		},
		{
			name: 'One of a raid',
			who: {
				...calm,
				username: 'user4821',
				displayName: false,
				age: AGES[1],
				joins: 12,
				sameAvatar: 6
			}
		},
		{
			name: 'A scammer',
			who: {
				...calm,
				username: 'free-nitro',
				avatar: 'none',
				age: AGES[0],
				link: true,
				everyone: true
			}
		}
	];

	let who = $state<Newcomer>({ ...people[1].who });
	let picked = $state(1);
	let guard = $state(false);

	const result = $derived(score(who, [STAFF]));
	const limit = $derived(ALERT - (guard ? ON_GUARD : 0));
	const caught = $derived(result.score >= limit);
	const age = $derived(AGES.indexOf(who.age));

	const sound = new Sound(['pop', 'nope', 'chime', 'blip']);
	let root: HTMLElement;
	onMount(() => listen(sound, root));

	let before = untrack(() => ({ caught, score: result.score }));
	$effect(() => {
		if (caught !== before.caught) sound.play(caught ? 'nope' : 'chime', caught ? 0.35 : 0.4);
		else if (result.score !== before.score) sound.play('blip', 0.2, 0.8 + result.score / 90, 0.04);
		before = { caught, score: result.score };
	});

	function pick(i: number) {
		picked = i;
		who = { ...people[i].who };
		sound.play('pop', 0.45);
	}
	const own = () => (picked = -1);
</script>

<div class={['demo', { caught }]} bind:this={root}>
	<div class="who">
		<div class="people" role="group" aria-label="Example accounts">
			{#each people as { name }, i (name)}
				<button aria-pressed={i === picked} onclick={() => pick(i)}>{name}</button>
			{/each}
		</div>
		<label class="name">
			<span>Username</span>
			<input
				type="text"
				bind:value={who.username}
				oninput={own}
				maxlength="32"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
			/>
			<small>{STAFF} is a moderator here.</small>
		</label>
		<label class="age">
			<span>Account age <b><Change text={ago(who.age)} y={9} /></b></span>
			<input
				type="range"
				min="0"
				max={AGES.length - 1}
				value={age}
				oninput={(e) => {
					who.age = AGES[+e.currentTarget.value];
					own();
				}}
				aria-valuetext={ago(who.age)}
			/>
		</label>
		<div class="checks">
			<label
				><input
					type="checkbox"
					checked={who.avatar === 'none'}
					onchange={(e) => {
						who.avatar = e.currentTarget.checked ? 'none' : 'still';
						own();
					}}
				/><span>No avatar</span></label
			>
			<label
				><input
					type="checkbox"
					checked={who.joins >= 5}
					onchange={(e) => {
						who.joins = e.currentTarget.checked ? 12 : 1;
						own();
					}}
				/><span>Joined in a crowd</span></label
			>
			<label
				><input
					type="checkbox"
					checked={who.sameAvatar >= 2}
					onchange={(e) => {
						who.sameAvatar = e.currentTarget.checked ? 6 : 0;
						own();
					}}
				/><span>Same avatar as others</span></label
			>
			<label
				><input type="checkbox" bind:checked={who.link} onchange={own} /><span
					>Opens with a link</span
				></label
			>
			<label
				><input type="checkbox" bind:checked={who.everyone} onchange={own} /><span
					>Pings everyone</span
				></label
			>
			<label
				><input type="checkbox" bind:checked={who.booster} onchange={own} /><span
					>Boosts the server</span
				></label
			>
			<label
				><input type="checkbox" bind:checked={who.flagged} onchange={own} /><span
					>Flagged elsewhere</span
				></label
			>
			<label class="guard"
				><input type="checkbox" bind:checked={guard} /><span>Another server is being raided</span
				></label
			>
		</div>
		<SoundButton inline />
	</div>

	<div class="verdict">
		<div class="score">
			<strong><Count value={result.score} /></strong>
			<p aria-live="polite"><Change text={caught ? 'Moderators get an alert' : 'Let them in'} /></p>
		</div>
		<div class="bar" aria-hidden="true">
			<i style:width="{result.score}%"></i><b style:left="{limit}%"></b>
		</div>
		<div class="reasons" {@attach follow}>
			<ul>
				{#each result.signals as { id, delta, text } (id)}
					<li
						in:arrive={{ x: -16, y: 0 }}
						out:leave={{ x: 16, y: 0 }}
						animate:flip={{ duration: shuffle }}
					>
						<span>{text}</span><em class={{ good: delta < 0 }}
							>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</em
						>
					</li>
				{:else}
					<li in:arrive={{ delay: 180 }}>Nothing stands out.</li>
				{/each}
			</ul>
		</div>
	</div>
</div>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		overflow: hidden;
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	.who,
	.verdict {
		display: grid;
		align-content: start;
		gap: 24px;
		min-width: 0;
		padding: clamp(22px, 2.7vw, 46px);
	}

	.verdict {
		background: rgb(0 0 0 / 0.3);
	}

	.people,
	.checks {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.people button,
	.checks span {
		display: block;
		padding: 0.5em 1em 0.55em;
		border-radius: 99px;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
		color: inherit;
		font-size: 17px;
		font-weight: 650;
		line-height: 1.2;
		cursor: pointer;
		transition:
			color 0.25s,
			background-color 0.25s,
			border-radius 0.6s var(--spring);
	}

	.people button:hover,
	.checks label:hover span {
		border-radius: 12px;
	}

	.people [aria-pressed='true'],
	.checks input:checked + span {
		border-radius: 12px;
		background: var(--cream);
		color: var(--ink);
	}

	.checks .guard input:checked + span {
		background: var(--amber);
		color: var(--amber-ink);
	}

	.checks label {
		position: relative;
	}

	.checks input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.checks input:focus-visible + span {
		outline: 3px solid var(--cream);
		outline-offset: 3px;
	}

	.name,
	.age {
		display: grid;
		gap: 9px;
	}

	.name span,
	.age span {
		font-weight: 650;
	}

	.name input {
		width: 100%;
		padding: 0.5em 0.8em;
		border: 0;
		border-radius: 18px;
		background: var(--cream);
		color: var(--ink);
		font-family: var(--code);
		font-size: clamp(19px, 1.7vw, 27px);
	}

	.name small {
		font-size: 15px;
		opacity: 0.75;
	}

	.age input {
		width: 100%;
		accent-color: var(--amber);
	}

	.age b {
		margin-left: 0.4em;
		color: var(--lemon);
	}

	.score {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 6px 22px;
	}

	.score strong {
		min-width: 1.7em;
		font-size: clamp(76px, 9vw, 170px);
		font-weight: 900;
		font-stretch: 112%;
		letter-spacing: -0.06em;
		line-height: 0.8;
		color: #58b377;
		transition: color 0.3s;
	}

	.caught .score strong {
		color: #f0563f;
	}

	.score p {
		font-size: clamp(20px, 1.8vw, 30px);
		font-weight: 750;
		line-height: 1.1;
	}

	/* The line is where the bot speaks up. */
	.bar {
		position: relative;
		height: 22px;
		border-radius: 11px;
		background: color-mix(in srgb, var(--box-text) 14%, transparent);
	}

	.bar i {
		display: block;
		height: 100%;
		min-width: 22px;
		border-radius: 11px;
		background: #58b377;
		transition:
			width 0.7s var(--spring),
			background 0.3s;
	}

	.caught .bar i {
		background: #f0563f;
	}

	.bar b {
		position: absolute;
		top: -9px;
		bottom: -9px;
		width: 6px;
		margin-left: -3px;
		border-radius: 3px;
		background: var(--cream);
		transition: left 0.7s var(--spring);
	}

	ul {
		display: grid;
		gap: 8px;
	}

	li {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		padding: 11px 18px 12px;
		border-radius: 18px;
		background: color-mix(in srgb, var(--box-text) 9%, transparent);
		font-size: 17px;
		line-height: 1.3;
	}

	em {
		flex: none;
		transition: color 0.3s;
		font-size: 20px;
		font-style: normal;
		font-weight: 800;
		color: #ff8a72;
	}

	em.good {
		color: #7fd09a;
	}

	@media (min-width: 861px) {
		.verdict {
			min-height: 640px;
		}
	}

	@media (max-width: 860px) {
		.demo {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
