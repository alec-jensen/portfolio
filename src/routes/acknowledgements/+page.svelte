<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Acknowledgements · Alec Jensen</title>
	<meta name="description" content="Acknowledgements for Alec Jensen Development" />
</svelte:head>

<Policy mark="Thx" shape="drop" tone="amber" toy="thanks" longest={18}>
	<div class="top">
		<h1>Acknowledgements</h1>

		<p>
			This page is dedicated to recognizing the open-source projects, critical infrastructure
			providers, design communities, and security researchers whose work makes Alec Jensen
			Development's services possible, stable, and secure. We are deeply grateful for the
			foundational contributions of the community.
		</p>
	</div>

	<!-- Open Source -->
	<Panel tone="red" id="open-source-contributions"
		><div class="clause">
			<h2>Open Source Contributions</h2>
			<div>
				<p>
					The majority of the code, tools, and libraries used across the websites and services
					(including <em>alecj.com</em>, <em>alecj.tk</em>, and <em>3ln.me</em>) are made available
					under open-source licenses. We gratefully rely on countless libraries, frameworks, and
					tools provided by the open-source community to build, secure, and deliver our
					applications.
				</p>
				<p>
					Specific license information and comprehensive lists of dependencies for individual
					projects can be found on the respective service's documentation or repository.
				</p>
			</div>
		</div></Panel
	>

	<!-- Infrastructure & Security -->
	<Panel tone="sky" id="infrastructure-security-dependencies"
		><div class="clause">
			<h2>Infrastructure & Security Dependencies</h2>
			<div>
				<p>
					These critical services help us deliver content reliably and maintain a robust defense
					against malicious activity:
				</p>
				<ul>
					<li>
						<strong>Web Security & WAF:</strong> Services like CrowdSec for threat mitigation and abuse
						prevention.
					</li>
					<li>
						<strong>Analytics:</strong> Privacy-respecting analytics tools such as Swetrix, used solely
						for aggregated site performance measurement.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Assets & Design -->
	<Panel tone="dark" id="assets-design-inspiration"
		><div class="clause">
			<h2>Assets & Design Inspiration</h2>
			<div>
				<ul>
					<li>
						Icons and SVGs used across the Services are subject to their respective licenses (e.g.,
						open-source icon packs).
					</li>
					<li>
						The overall design, user experience patterns, and documentation structure are inspired
						by the collective knowledge of the broader web development community.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Security Researchers -->
	<Panel tone="lemon" id="security-researchers"
		><div class="clause">
			<h2>Security Researchers</h2>
			<div>
				<p>
					We formally recognize and thank the security researchers who responsibly disclose
					vulnerabilities in accordance with our policy. These contributions are vital to
					maintaining the integrity of Alec Jensen Development's services.
				</p>
				<p>
					For information on our disclosure process and safe harbor guidelines, please consult the <a
						href="/security">Alec Jensen Development Security Policy</a
					>.
				</p>

				<p class="updated">Last updated: October 12, 2025</p>
			</div>
		</div></Panel
	>
</Policy>
