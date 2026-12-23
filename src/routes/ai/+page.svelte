<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>AI Transparency · Alec Jensen</title>
	<meta name="description" content="How kidney bot works and how it uses data" />
</svelte:head>

<Policy mark="01" shape="leaf" tone="red" toy="decode">
	<div class="top">
		<h1>AI Transparency</h1>
		<p class="updated">Last updated: December 22, 2026</p>
	</div>

	<Panel tone="sky" id="what-is-kidney-bot"
		><div class="clause">
			<h2>What is kidney bot?</h2>
			<div>
				<p>
					kidney bot is a Discord moderation bot. It can optionally use an AI model to evaluate
					messages for potentially harmful content and delete them when they cross a configured
					threshold.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="dark" id="where-it-operates"
		><div class="clause">
			<h2>Where it operates</h2>
			<div>
				<p>
					kidney bot only operates in Discord servers where it has been invited and granted the
					necessary permissions by the server administrators. The AI features must be explicitly
					enabled by the server administrators. While they are on, the text of messages in that
					server may be sent to Google for scoring. This is the administrators’ choice for the whole
					server, so I ask administrators to tell their members when it is on. If you’re not sure,
					ask them. The <a href="/privacy#data-sharing-and-disclosure">Privacy Policy</a> covers what
					is shared.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="lemon" id="how-the-ai-filtering-works"
		><div class="clause">
			<h2>How the AI filtering works</h2>
			<div>
				<p>
					Google is shutting Perspective down after December 31, 2026. I am removing this feature
					from kidney bot, and it does not work after that date.
				</p>
				<ul>
					<li>
						Model: Google’s Perspective API may be used to score message text for toxicity and
						related categories.
					</li>
					<li>
						What may be sent to Perspective: the message text (and optional language hint) for
						scoring.
					</li>
					<li>
						Decision: if a score exceeds an admin‑configured threshold, the bot may delete the
						message and optionally log the event.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<Panel tone="wine" id="what-i-store"
		><div class="clause">
			<h2>What I store</h2>
			<div>
				<p>
					As noted in the Privacy Policy, kidney bot stores data in MongoDB. To operate moderation
					and provide audit logs, I may store minimal metadata such as:
				</p>
				<ul>
					<li>Discord IDs (user, message, channel, and server IDs), timestamps</li>
					<li
						>Category scores returned by Perspective (e.g., toxicity) and the delete/allow decision</li
					>
					<li>Configuration settings for a server (e.g., enabled categories and thresholds)</li>
				</ul>
				<p>I try to minimize retention and avoid storing unnecessary personal data.</p>
			</div>
		</div></Panel
	>

	<Panel tone="amber" id="retention-and-use"
		><div class="clause">
			<h2>Retention and use</h2>
			<div>
				<ul>
					<li>
						Logs are kept only as long as necessary for moderation, troubleshooting, and abuse
						prevention.
					</li>
					<li>Data is not sold or used for advertising or behavioral profiles.</li>
					<li>
						Submitted text is used solely for moderation scoring; I do not use it to train my own
						models.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<Panel tone="red" id="administration-and-controls"
		><div class="clause">
			<h2>Administration and controls</h2>
			<div>
				<ul>
					<li
						>Server admins can enable/disable AI filtering, choose categories, and set thresholds.</li
					>
					<li>
						Admins may request deletion of bot logs for their server subject to verification and
						applicable limits.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<Panel tone="sky" id="notes-about-third-party-services"
		><div class="clause">
			<h2>Notes about third‑party services</h2>
			<div>
				<p>
					When enabled, message text submitted for scoring is processed by Google’s Perspective API
					and is subject to Google’s applicable terms and privacy notices. Only what’s needed for
					scoring is sent.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="dark" id="contact"
		><div class="clause">
			<h2>Contact</h2>
			<div>
				<p
					>Questions about kidney bot or AI filtering? Email <a href="mailto:alec@alecj.com"
						>alec@alecj.com</a
					>.</p
				>
			</div>
		</div></Panel
	>
</Policy>
