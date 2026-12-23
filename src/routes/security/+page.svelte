<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Security Policy · Alec Jensen</title>
	<meta name="description" content="Security policy for the services Alec Jensen runs" />
</svelte:head>

<Policy mark="***" shape="square" tone="amber" toy="decode">
	<div class="top">
		<h1>Security Policy</h1>

		<p>
			I run these services on my own and take their security seriously. This policy covers what you
			can test, how to report a problem, and the requirements for security researchers engaging in
			good-faith testing.
		</p>
	</div>

	<!-- Scope -->
	<Panel tone="sky" id="scope-and-covered-assets"
		><div class="clause">
			<h2>Scope and Covered Assets</h2>
			<div>
				<p>
					<strong>In scope:</strong> websites and APIs that I run on <em>alecj.com</em>,
					<em>alecj.tk</em>,
					<em>3ln.me</em>, <em>jensenphoto.net</em>, and their subdomains, and the kidney bot
					Discord bot.
				</p>
				<p>
					<strong>Out of scope:</strong> everything else, including IP addresses on their own, the networks
					and hosting providers behind these sites, and services run by other companies, such as Discord,
					social media, and payment processors. If you’re not sure, ask me first.
				</p>
			</div>
		</div></Panel
	>

	<!-- Reporting -->
	<Panel tone="dark" id="vulnerability-reporting-process"
		><div class="clause">
			<h2>Vulnerability Reporting Process</h2>
			<div>
				<p>
					I appreciate the efforts of security researchers in improving the security of my Services.
					Please follow these guidelines for responsible disclosure:
				</p>
				<ul>
					<li>
						<strong>Method of Contact:</strong> Report the vulnerability using a contact method
						found on the <a href="/contact">Contact me</a> page. Please use encrypted communication if
						available.
					</li>
					<li>
						<strong>Required Details:</strong> Your report must be clear, detailed, and actionable,
						including:
						<ul>
							<li>A concise description of the vulnerability.</li>
							<li>
								Detailed, repeatable steps to reproduce the issue (including any necessary tools or
								scripts).
							</li>
							<li>The potential security impact and severity.</li>
							<li>Any relevant proof-of-concept code, screenshots, or network traffic logs.</li>
						</ul>
					</li>
					<li>
						<strong>Non-Disclosure:</strong> Please keep the details private until the problem is fixed
						or 90 days have passed since your report, whichever comes first. After that you’re free to
						write about it.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Response Timelines -->
	<Panel tone="lemon" id="response-and-remediation-timelines"
		><div class="clause">
			<h2>Response and Remediation Timelines</h2>
			<div>
				<p>Because I handle reports by myself, these are goals and not guarantees:</p>
				<ul>
					<li><strong>Acknowledgement:</strong> Within 5 business days of receipt.</li>
					<li>
						<strong>Triage & Assessment:</strong> Within 14 business days to confirm validity and severity.
					</li>
					<li>
						<strong>Fix & Mitigation:</strong> Targeted within 90 days. Remediation time is dependent
						on the complexity and severity of the vulnerability.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Testing Guidelines -->
	<Panel tone="wine" id="guidelines-for-authorized-testing"
		><div class="clause">
			<h2>Guidelines for Authorized Testing</h2>
			<div>
				<p>
					To qualify for <em>Safe Harbor</em> (non-prosecution), all research activities must strictly
					adhere to the following rules:
				</p>
				<ul>
					<li>Only test against assets explicitly covered under the Scope section.</li>
					<li>
						Respect the integrity and availability of the Services. Do not conduct <em
							>Denial-of-Service (DoS), rate-limiting attacks</em
						>, or any test that could degrade or disrupt production services.
					</li>
					<li>
						Do not engage in testing that could violate user privacy, such as accessing, collecting,
						deleting, or altering data belonging to other users.
					</li>
					<li>
						<em>Absolutely no social engineering, phishing, or physical security attacks</em> against
						any person or infrastructure.
					</li>
					<li>Limit testing to the minimum necessary to prove the vulnerability's existence.</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Safe Harbor and Legal -->
	<Panel tone="amber" id="safe-harbor"
		><div class="clause">
			<h2>Safe Harbor</h2>
			<div>
				<p>
					If you make a good faith effort to comply with this policy during your security research,
					I consider that research authorized, and I will not take legal action against you over it
					or ask law enforcement to investigate it. I can only speak for myself: this doesn’t cover
					other companies’ systems, and it can’t stop them or anyone else from acting on their own.
				</p>
			</div>
		</div></Panel
	>

	<!-- Out of Scope -->
	<Panel tone="red" id="general-exclusions-out-of-scope"
		><div class="clause">
			<h2>General Exclusions (Out of Scope)</h2>
			<div>
				<p>
					The following categories of vulnerabilities or testing activities are considered <strong
						>Out of Scope</strong
					> and typically do not qualify for recognition or remediation:
				</p>
				<ul>
					<li>Denial-of-Service (DoS) and volumetric attacks.</li>
					<li>
						<strong>Theoretical or Best-Practice Recommendations</strong>: Best-practice or
						security-hardening recommendations (e.g., missing security headers, missing DNS records)
						without a proven, demonstrable security impact that leads to a direct exploit.
					</li>
					<li>
						<strong>Client-Side Issues</strong>: Issues requiring unverifiable user-agents, rooted
						devices, or outdated browser versions to exploit.
					</li>
					<li>
						Vulnerabilities only exploitable through man-in-the-middle (MITM) attacks, unless the
						vulnerability allows a bypass of transport layer security (TLS).
					</li>
					<li>
						<strong>Self-XSS</strong>: Cross-Site Scripting (XSS) that only affects the user and
						cannot be exploited by an attacker against other users.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Recognition -->
	<Panel tone="sky" id="recognition"
		><div class="clause">
			<h2>Recognition</h2>
			<div>
				<p>
					I am happy to credit researchers who responsibly report significant, valid, and previously
					unknown vulnerabilities. Recognition will be provided on my <a href="/acknowledgements"
						>Acknowledgements</a
					> page, with the researcher's permission.
				</p>

				<p class="updated">Last updated: December 22, 2026</p>
			</div>
		</div></Panel
	>
</Policy>
