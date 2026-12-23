<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import Swap from '$lib/toys/Swap.svelte';
	import { develop } from '$lib/motion';
</script>

<ProjectHead
	blob={badges.homelab}
	title="Homelab"
	description="The self-hosted apps Alec Jensen uses for files, photos, email and monitoring."
>
	<p
		>I host my own apps so that my files stay on my own hardware and I don’t need a subscription for
		each service. In return, I’m the one who has to look after them.</p
	>
	<p>These are some of the ones I use, and what I use them for.</p>
</ProjectHead>

<Topic tone="amber" title="What I replaced" wide>
	<p>Choose a service to see what I use instead.</p>
	{#snippet figure()}
		<Swap />
	{/snippet}
</Topic>

<Topic
	tone="sky"
	title="Nextcloud"
	blob={{ shape: 'leaf', tone: 'wine', big: ['Files'], small: 'and calendars' }}
	wide
>
	<p
		>I use <a href="https://nextcloud.com">Nextcloud</a> instead of Google Drive, and it also keeps my
		calendars and contacts. It can be extended with apps, and two of them turn it into my photo library.</p
	>
	{#snippet figure()}
		<div class="apps">
			<div id="memories">
				<h3><a href="https://memories.gallery">Memories</a></h3>
				<p>
					This is my replacement for Google Photos, with a timeline, albums, and a map that work
					with the folders I already have.
				</p>
			</div>
			<div id="recognize">
				<h3><a href="https://apps.nextcloud.com/apps/recognize">Recognize</a></h3>
				<p
					>Recognize tags the faces and objects in my photos with models that run on my own server,
					so none of them are sent anywhere.</p
				>
			</div>
			<p class="both">With both installed, I can browse my photos by person in Memories.</p>
		</div>
	{/snippet}
</Topic>

<Topic tone="red" title="mailcow" blob={{ shape: 'drop', tone: 'lemon', big: ['My', 'email'] }}>
	<p
		>My email runs on <a href="https://mailcow.email">mailcow</a>, which is a complete mail server
		in Docker with webmail, aliases, and spam filtering, all managed from a web page.</p
	>
	<p
		>Email takes more care than most apps, because other mail servers reject your messages unless
		SPF, DKIM, DMARC, and reverse DNS are set up correctly, and they have to stay that way.</p
	>
</Topic>

<div class="pair two">
	<Panel tone="dark" id="portainer">
		<h2>Portainer</h2>
		<p
			>I use <a href="https://www.portainer.io">Portainer</a> to read logs, open a shell, and redeploy
			containers from a web page. It has full control over all of them, so it needs a strong password.</p
		>
	</Panel>
	<Panel tone="lemon" id="beszel">
		<h2>Beszel</h2>
		<p
			><a href="https://beszel.dev">Beszel</a> collects processor, memory, disk, and container stats,
			and alerts me when something is wrong, such as a disk that’s almost full.</p
		>
	</Panel>
</div>

<Topic tone="wine" title="Also worth a look" wide>
	<p
		>These help with getting to your apps and keeping them safe. None of them replaces updates,
		backups, and strong logins.</p
	>
	{#snippet figure()}
		<div class="apps three">
			<div id="netbird">
				<h3><a href="https://netbird.io">NetBird</a></h3>
				<p
					>A private WireGuard network between your devices, so you can reach your apps from
					anywhere without putting them on the internet.</p
				>
			</div>
			<div id="authentik">
				<h3><a href="https://goauthentik.io">authentik</a></h3>
				<p
					>A single login for anything that supports OAuth, SAML, or LDAP. It takes some effort to
					set up, so it makes the most sense once you host several apps.</p
				>
			</div>
			<div id="crowdsec">
				<h3><a href="https://www.crowdsec.net">CrowdSec</a></h3>
				<p
					>Reads logs to detect attacks like password guessing and blocks the source. Its users
					share the addresses they catch.</p
				>
			</div>
		</div>
		<p>I also report attacks to AbuseIPDB, a public database of abusive IP addresses.</p>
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

<style>
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--gap);
	}

	.two h2 {
		margin-bottom: 0.5em;
	}

	.apps {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 14px;
	}

	.three {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.apps > * {
		padding: clamp(24px, 2.8vw, 44px);
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	.apps h3 {
		margin-bottom: 0.5em;
	}

	.apps .both {
		grid-column: 1 / -1;
		max-width: none;
		padding-block: 24px;
		font-weight: 600;
	}

	.badge {
		display: block;
		width: fit-content;
		max-width: 100%;
		margin-top: 18px;
		break-before: avoid;
		break-inside: avoid;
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
