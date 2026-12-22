<script lang="ts">
	import Blob from '$lib/components/Blob.svelte';
	import Code from '$lib/components/Code.svelte';
	import Panel from '$lib/components/Panel.svelte';

	const machine = [
		['Laptop', 'Gigabyte A5 K1'],
		['Processor', 'AMD Ryzen 7 5800H'],
		['Graphics', 'NVIDIA GeForce RTX 3060'],
		['Memory', '32 GB']
	];

	const settings = `{
  <i>"workbench.colorTheme"</i>: <i>"One Dark Pro"</i>,
  <i>"workbench.iconTheme"</i>: <i>"material-icon-theme"</i>,
  <i>"editor.fontFamily"</i>: <i>"'Fira Code'"</i>,
  <i>"editor.fontLigatures"</i>: <b>false</b>,
  <i>"editor.formatOnSave"</i>: <b>true</b>,
  <i>"files.autoSave"</i>: <i>"afterDelay"</i>
}`;

	const extensions = [
		{
			name: 'firescript',
			text: 'The extension I wrote for my own language.',
			href: 'https://github.com/alec-jensen/firescript/tree/main/editors/vscode'
		},
		{
			name: 'Robotics Developer Environment',
			text: 'Support for ROS 2 launch files, topics, and URDF.'
		},
		{ name: 'Remote Development', text: 'Opens projects inside containers.' },
		{ name: 'GitLens', text: 'Shows who last changed each line.' },
		{ name: 'Even Better TOML', text: 'Highlighting and validation for TOML files.' },
		{ name: 'Rainbow CSV', text: 'Gives each CSV column its own color.' },
		{ name: 'indent-rainbow', text: 'Colors each level of indentation.' },
		{ name: 'Language support', text: 'Svelte, Go, rust-analyzer, Pylance and Nim.' }
	];
</script>

<svelte:head>
	<title>Setup · Alec Jensen</title>
	<meta name="description" content="The computer, editor and settings Alec Jensen works with." />
</svelte:head>

<div class="head">
	<h1>Setup</h1>
	<div class="blob"><Blob shape="square" tone="sky" big={['Fira', 'Code']} /></div>
</div>

<div class="pair two">
	<Panel tone="amber">
		<h2>Computer</h2>
		<dl>
			{#each machine as [what, which] (what)}
				<div><dt>{what}</dt><dd>{which}</dd></div>
			{/each}
		</dl>
	</Panel>
	<Panel tone="red">
		<h2>System</h2>
		<p
			>I use Fedora for most things and Windows for games, and my projects need both, since <a
				href="/projects/firescript">firescript</a
			>
			compiles to Windows programs and <a href="/projects/rosman">rosman</a> has to work on either one.</p
		>
	</Panel>
</div>

<Panel tone="dark">
	<div class="split">
		<div>
			<h2>Editor</h2>
			<p> I use VS Code with the One Dark Pro theme and Fira Code, with ligatures turned off. </p>
		</div>
		<Code label="settings.json" html={settings} />
	</div>
</Panel>

<Panel tone="lemon">
	<h2>Extensions</h2>
	<ul class="rows">
		{#each extensions as { name, text, href } (name)}
			<li>
				<h3
					>{#if href}<a {href}>{name}</a>{:else}{name}{/if}</h3
				>
				<p>{text}</p>
			</li>
		{/each}
	</ul>
</Panel>

<style>
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.blob {
		flex: none;
		width: clamp(100px, 17vw, 330px);
		margin-right: clamp(4px, 3.5vw, 60px);
	}

	h1 {
		padding: clamp(30px, 6vw, 90px) clamp(8px, 3vw, 54px) clamp(34px, 5vw, 80px);
		font-size: clamp(56px, 15.5vw, 290px);
		line-height: 0.82;
	}

	h2 {
		margin-bottom: 0.5em;
		font-size: clamp(42px, 5.6vw, 104px);
	}

	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	dl {
		display: grid;
		gap: 14px;
	}

	dl div {
		display: grid;
		grid-template-columns: 6.5em 1fr;
		gap: 16px;
		font-size: clamp(18px, 1.5vw, 24px);
	}

	dt {
		opacity: 0.75;
	}

	dd {
		font-weight: 650;
	}

	.split {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: center;
		gap: 34px clamp(30px, 5vw, 88px);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(28px, 3vw, 50px) clamp(24px, 3vw, 54px);
	}

	h3 {
		margin-bottom: 0.4em;
		font-size: clamp(22px, 1.8vw, 30px);
	}

	li p {
		font-size: 17px;
	}

	@media (max-width: 1100px) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 860px) {
		.two,
		.split {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 520px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
