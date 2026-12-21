<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Swap from '$lib/toys/Swap.svelte';
	import { develop } from '$lib/motion';

	const start = [
		{ name: 'Pick one', text: 'One app you’d open every day. A second can wait.' },
		{ name: 'Compose it', text: 'Docker Compose keeps the whole setup in one file.' },
		{ name: 'Back it up', text: 'Then restore it once. A backup you never tried is a guess.' },
		{ name: 'Keep it private', text: 'Put it on a private network. Few things need to be public.' },
		{ name: 'Update it', text: 'Read the release notes first, and take a backup before.' }
	];
</script>

<ProjectHead
	blob={{ shape: 'pill', tone: 'red', big: ['Self', 'hosted'] }}
	title="Homelab"
	description="The self-hosted apps Alec Jensen finds most useful, what each one is good for, and how to start."
>
	<p>
		I’d rather run software than rent it. These are the apps I get the most out of, and what to know
		before you try them.
	</p>
</ProjectHead>

<Topic tone="amber" title="Trade something in" wide>
	<p>Pick something you use now, and see what could take its place on a machine of your own.</p>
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
	<p>
		Files that sync between your devices, with calendars, contacts and sharing links. It’s the one
		to try first, because everybody in the house can use it.
	</p>
	<p>
		It grows through apps, and two of them turn it into a photo library.
		<a href="https://nextcloud.com">nextcloud.com</a>
	</p>
	{#snippet figure()}
		<div class="apps">
			<div>
				<h3><a href="https://memories.gallery">Memories</a></h3>
				<p>
					A fast timeline of every photo you have, with albums and a map. It reads the dates and
					places already in your files and leaves the folders as they are.
				</p>
			</div>
			<div>
				<h3><a href="https://apps.nextcloud.com/apps/recognize">Recognize</a></h3>
				<p>
					Finds faces and objects in your photos and tags them. The models run on your own server,
					so no picture has to leave it.
				</p>
			</div>
			<p class="both">
				Together, Memories can show you one person across all your photos, the way the big photo
				services do.
			</p>
		</div>
	{/snippet}
</Topic>

<div class="pair two">
	<Panel tone="red">
		<h2>mailcow</h2>
		<p>
			A complete mail server in a set of containers: mailboxes, aliases, spam filtering and webmail,
			run from one admin page.
		</p>
		<p>
			Receiving is easy. Sending is the hard part, because other servers have to trust you. Get SPF,
			DKIM, DMARC and reverse DNS right before you move an address you care about.
		</p>
		<p class="link"><a href="https://mailcow.email">mailcow.email</a></p>
	</Panel>
	<Panel tone="lemon">
		<h2>NetBird</h2>
		<p>
			A private network between your devices, built on WireGuard. They connect to each other
			directly where they can, and rules decide who may reach what.
		</p>
		<p>
			It’s the best answer to “how do I open this from my phone”, because the app itself never has
			to face the internet.
		</p>
		<p class="link"><a href="https://netbird.io">netbird.io</a></p>
	</Panel>
</div>

<div class="pair two">
	<Panel tone="dark">
		<h2>Portainer</h2>
		<p>
			A web page for Docker. You can see what’s running, read the logs, open a shell and redeploy a
			stack without remembering a single flag.
		</p>
		<p>
			It’s a great way to learn what containers are doing. It also controls all of them, so guard it
			like a root password.
		</p>
		<p class="link"><a href="https://www.portainer.io">portainer.io</a></p>
	</Panel>
	<Panel tone="amber">
		<h2>Beszel</h2>
		<p>
			Monitoring that takes minutes to set up. A small agent on each machine reports processor,
			memory, disk and container use to one dashboard.
		</p>
		<p>
			Turn on the disk alert first. A full disk is the most boring way to lose a server, and the
			easiest to see coming.
		</p>
		<p class="link"><a href="https://beszel.dev">beszel.dev</a></p>
	</Panel>
</div>

<Topic
	tone="lemon"
	title="authentik"
	blob={{ shape: 'arch', tone: 'red', big: ['One'], small: 'login' }}
>
	<p>
		Single sign-on for your own apps. You log in once, and everything that supports OAuth, SAML or
		LDAP takes its word for it. Apps without any login can sit behind it too.
	</p>
	<p>
		It’s worth it once you have three or four apps. New people get one account, two-factor is set in
		one place, and somebody who leaves is removed everywhere at once.
		<a href="https://goauthentik.io">goauthentik.io</a>
	</p>
</Topic>

<Topic
	tone="wine"
	title="CrowdSec"
	blob={{ shape: 'circle', tone: 'sky', big: ['Shared'], small: 'blocklists' }}
>
	<p>
		It reads your logs, spots behaviour like password guessing, and blocks the address. Everyone who
		runs it can share what they caught, so many attackers are blocked before their first try.
	</p>
	<p>
		I also report to AbuseIPDB, another shared list of addresses that have been caught attacking
		servers. <a href="https://www.crowdsec.net">crowdsec.net</a>
	</p>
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

<Topic tone="sky" title="How to start" wide>
	<p>
		Any spare computer will do. An old laptop is a fine first server, and it comes with its own
		battery.
	</p>
	<p>The order matters more than the hardware.</p>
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
