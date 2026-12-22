<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Swap from '$lib/toys/Swap.svelte';
	import { develop } from '$lib/motion';

	const start = [
		{ name: 'Pick one', text: 'Start with one app you’d actually use every day.' },
		{ name: 'Use Compose', text: 'Docker Compose keeps your whole setup in one file.' },
		{ name: 'Back it up', text: 'Restore a backup at least once to make sure it works.' },
		{
			name: 'Keep it private',
			text: 'Use a VPN, since most apps don’t need to be on the internet.'
		},
		{ name: 'Update it', text: 'Read the release notes and make a backup before you update.' }
	];
</script>

<ProjectHead
	blob={{ shape: 'pill', tone: 'red', big: ['Self', 'hosted'] }}
	title="Homelab"
	description="Self-hosted apps I'd recommend, what they're good for, and how to get started."
>
	<p
		>This is a guide to the self-hosted apps I’d recommend for replacing cloud subscriptions, with
		what each one is good at and what to know before you install it.</p
	>
</ProjectHead>

<Topic tone="amber" title="What to replace" wide>
	<p>Choose a service you use to see which app could replace it.</p>
	{#snippet figure()}
		<Swap />
	{/snippet}
</Topic>

<Topic
	tone="sky"
	title="Nextcloud"
	blob={{ shape: 'leaf', tone: 'wine', big: ['Start', 'here'] }}
	wide
>
	<p
		>Nextcloud replaces Google Drive with file sync, sharing, calendars, and contacts on your own
		server, which makes it the best place to start. It can be extended with apps, including two that
		turn it into a photo library. <a href="https://nextcloud.com">nextcloud.com</a></p
	>
	{#snippet figure()}
		<div class="apps">
			<div>
				<h3><a href="https://memories.gallery">Memories</a></h3>
				<p>
					A Google Photos replacement with a timeline, albums, and a map that works with your
					existing folders.
				</p>
			</div>
			<div>
				<h3><a href="https://apps.nextcloud.com/apps/recognize">Recognize</a></h3>
				<p> Tags faces and objects in your photos using models that run on your own server. </p>
			</div>
			<p class="both">With both installed, you can browse your photos by person in Memories.</p>
		</div>
	{/snippet}
</Topic>

<div class="pair two">
	<Panel tone="red">
		<h2>mailcow</h2>
		<p
			>mailcow is a complete mail server in Docker with webmail, aliases, and spam filtering, all
			managed from a web page.</p
		>
		<p
			>Other mail servers will reject your messages unless SPF, DKIM, DMARC, and reverse DNS are set
			up correctly, so test those before you move an important address to it.</p
		>
		<p class="link"><a href="https://mailcow.email">mailcow.email</a></p>
	</Panel>
	<Panel tone="lemon">
		<h2>NetBird</h2>
		<p
			>NetBird connects your devices in a private WireGuard network, so you can reach your apps from
			anywhere without exposing them to the internet, and set rules for which devices can talk to
			each other.</p
		>
		<p class="link"><a href="https://netbird.io">netbird.io</a></p>
	</Panel>
</div>

<div class="pair two">
	<Panel tone="dark">
		<h2>Portainer</h2>
		<p
			>Portainer is a web interface for Docker where you can read logs, open a shell, and redeploy
			containers. It has full control over all of them, so protect it with a strong password.</p
		>
		<p class="link"><a href="https://www.portainer.io">portainer.io</a></p>
	</Panel>
	<Panel tone="amber">
		<h2>Beszel</h2>
		<p
			>Beszel is a lightweight monitor that collects processor, memory, disk, and container stats
			from each machine and can alert you when something is wrong, such as a disk that’s almost
			full.</p
		>
		<p class="link"><a href="https://beszel.dev">beszel.dev</a></p>
	</Panel>
</div>

<Topic
	tone="lemon"
	title="authentik"
	blob={{ shape: 'arch', tone: 'red', big: ['One'], small: 'login' }}
>
	<p
		>authentik gives all of your apps a single login, and works with anything that supports OAuth,
		SAML, or LDAP. It takes some effort to set up, so it makes the most sense once you host several
		apps or share them with other people. <a href="https://goauthentik.io">goauthentik.io</a></p
	>
</Topic>

<Topic
	tone="wine"
	title="CrowdSec"
	blob={{ shape: 'circle', tone: 'sky', big: ['Shared'], small: 'blocklists' }}
>
	<p
		>CrowdSec reads your logs to detect attacks like password guessing and blocks the source. Its
		users share the addresses they catch, so many attackers are blocked before they reach your
		server. <a href="https://www.crowdsec.net">crowdsec.net</a></p
	>
	<p>I also report attacks to AbuseIPDB, a public database of abusive IP addresses.</p>
	{#snippet figure()}
		<a
			class="badge"
			href="https://www.abuseipdb.com/user/75358"
			title="AbuseIPDB is an IP address blacklist for webmasters and sysadmins to report IP addresses engaging in abusive behavior on their networks"
		>
			<img
				src="https://www.abuseipdb.com/contributor/75358.svg?theme=dark"
				{@attach develop}
				alt="AbuseIPDB Contributor Badge"
				width="401"
				height="100"
			/>
		</a>
	{/snippet}
</Topic>

<Topic tone="sky" title="Getting started" wide>
	<p
		>You can start with a spare computer or an old laptop, and these are the steps I’d follow for
		the first app.</p
	>
	{#snippet figure()}
		<Flow steps={start} />
	{/snippet}
</Topic>

<style>
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	.two h2 {
		margin-bottom: 0.5em;
		font-size: clamp(44px, 5.4vw, 100px);
	}

	.link {
		margin-top: 1.4em;
		font-weight: 650;
	}

	.apps {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 14px;
	}

	.apps > * {
		padding: clamp(24px, 2.8vw, 44px);
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	.apps h3 {
		margin-bottom: 0.5em;
		font-size: clamp(30px, 3.2vw, 58px);
	}

	.apps .both {
		grid-column: 1 / -1;
		max-width: none;
		padding-block: 24px;
		font-size: clamp(19px, 1.5vw, 24px);
		font-weight: 600;
	}

	.badge {
		justify-self: start;
		align-self: center;
		max-width: 100%;
	}

	img {
		display: block;
		max-width: 100%;
		height: auto;
	}

	@media (max-width: 860px) {
		.two,
		.apps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
