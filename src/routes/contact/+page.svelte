<script lang="ts">
	import Change from '$lib/components/Change.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import Blob from '$lib/components/Blob.svelte';
	import { cipher } from '$lib/cipher';

	const sessionId = '0535c880f853d53e9043ffe3248cc5eec420f81d6c7128c8e58043eb64c538621f';
	let copied = $state<'yes' | 'no' | null>(null);

	async function copySession() {
		try {
			await navigator.clipboard.writeText(sessionId);
			copied = 'yes';
		} catch {
			copied = 'no';
		}
	}

	const open = [
		['Email', 'alec@alecj.com', 'mailto:alec@alecj.com'],
		['GitHub', 'alec-jensen', 'https://github.com/alec-jensen'],
		['LinkedIn', 'alecjensen08', 'https://www.linkedin.com/in/alecjensen08/'],
		['YouTube', '@alec.j', 'https://youtube.com/@alec.j'],
		['Instagram', 'alec.j.is.a.nerd', 'https://www.instagram.com/alec.j.is.a.nerd/'],
		['Devpost', 'alec-jensen', 'https://devpost.com/alec-jensen']
	];
</script>

<svelte:head>
	<title>Contact · Alec Jensen</title>
	<meta name="description" content="How to reach Alec Jensen, in the open or encrypted." />
</svelte:head>

<div class="head">
	<h1>Contact</h1>
	<div class="blob"
		><Blob
			shape="drop"
			tone="sky"
			big={['Hi']}
			small="say it back"
			href="mailto:alec@alecj.com"
		/></div
	>
</div>

<div class="pair two">
	<Panel tone="amber">
		<h2>In the open</h2>
		<dl>
			{#each open as [where, who, href] (where)}
				<div>
					<dt>{where}</dt>
					<dd><a {href}>{who}</a></dd>
				</div>
			{/each}
		</dl>
	</Panel>
	<Panel tone="wine">
		<h2 {@attach cipher}>Encrypted</h2>
		<dl>
			<div>
				<dt>Signal</dt>
				<dd>
					<a
						href="https://signal.me/#eu/1m15c0V5RROYN-PoBsOcp41qTWFFuoLM_-RbvgzHpKXrrulmvJtHwpkZlOEUHyWK"
						{@attach cipher}>Start a chat</a
					>
				</dd>
			</div>
			<div>
				<dt>Matrix</dt>
				<dd
					><a href="https://matrix.to/#/@alec:matrix.alecj.com" {@attach cipher}
						>@alec:matrix.alecj.com</a
					></dd
				>
			</div>
			<div>
				<dt>Session</dt>
				<dd>
					<button onclick={copySession}
						><Change text={copied === 'yes' ? 'ID copied' : 'Copy my ID'} /></button
					>
				</dd>
			</div>
			<div>
				<dt>Email</dt>
				<dd><a href="/.well-known/pgp-key.txt" {@attach cipher}>PGP key</a></dd>
			</div>
		</dl>
		<p class="note" aria-live="polite">
			<Change
				text={copied === 'no'
					? `Copying was blocked. The ID is ${sessionId}`
					: 'Session doesn’t open chats from links. Copy the ID and paste it into the app.'}
				block
			/>
		</p>
	</Panel>
</div>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.blob {
		flex: none;
		width: 17vw;
		margin-right: clamp(4px, 3.5vw, 60px);
		--ratio: 1;
	}

	h1 {
		font-size: clamp(54px, 15vw, 290px);
		line-height: 0.82;
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(34px, 5vw, 80px);
	}

	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: var(--gap);
	}

	h2 {
		font-size: clamp(40px, 4.9vw, 88px);
	}

	dl {
		display: grid;
		gap: 8px;
		margin-top: 34px;
	}

	/* Every way in is one big target. */
	dl div {
		position: relative;
		display: flex;
		align-items: baseline;
		gap: 1rem;
		padding: 17px 28px 19px;
		border-radius: 40px;
		background: var(--box);
		color: var(--box-text);
		transition:
			border-radius 0.6s var(--spring),
			translate 0.6s var(--spring);
	}

	dl div:hover {
		border-radius: 12px;
		translate: 10px 0;
	}

	dl :is(a, button) {
		text-decoration-color: transparent;
	}

	dl :is(a, button)::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	dt {
		width: 5.2em;
		flex: none;
		opacity: 0.75;
	}

	dd {
		font-size: clamp(19px, 1.75vw, 29px);
		font-weight: 700;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	button {
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.2em;
	}

	.note {
		margin-top: 28px;
		font-size: 16px;
		opacity: 0.8;
		overflow-wrap: anywhere;
	}

	@media (max-width: 860px) {
		dl div {
			gap: 0.6rem;
			padding-inline: 20px;
		}

		dt {
			width: 4.6em;
			font-size: 16px;
		}

		dd {
			font-size: clamp(16px, 4.9vw, 24px);
		}

		.two {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* No room for the small print in a shape this size. */
	@media (max-width: 560px) {
		.blob :global(small) {
			display: none;
		}
	}

	@media (max-width: 460px) {
		dl div {
			flex-wrap: wrap;
			gap: 2px;
			border-radius: 26px;
		}

		dt {
			width: 100%;
		}
	}
</style>
