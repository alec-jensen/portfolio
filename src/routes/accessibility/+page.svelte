<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Accessibility · Alec Jensen</title>
	<meta name="description" content="Accessibility statement for Alec Jensen Development" />
</svelte:head>

<Policy mark="Aa" shape="circle" tone="lemon" toy="size">
	<div class="top">
		<h1>Accessibility Statement</h1>
		<p class="updated">Last updated: October 20, 2025</p>
	</div>

	<Panel tone="red" id="our-commitment"
		><div class="clause">
			<h2>Our commitment</h2>
			<div>
				<p>
					We want everyone to be able to use this website. We aim to meet WCAG 2.2 Level AA across
					key pages and features.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="sky" id="measures-we-take"
		><div class="clause">
			<h2>Measures we take</h2>
			<div>
				<ul>
					<li>Semantic HTML, labels, and landmarks</li>
					<li>Keyboard operability and visible focus states</li>
					<li>Color contrast checks and reduced motion support</li>
					<li>Responsive layout and reflow up to 400% zoom</li>
					<li>Alt text for meaningful images; decorative images marked appropriately</li>
				</ul>
			</div>
		</div></Panel
	>

	<Panel tone="dark" id="compatibility"
		><div class="clause">
			<h2>Compatibility</h2>
			<div>
				<p>
					This site is designed to work with current versions of major browsers (Chrome, Firefox,
					Safari, Edge) on desktop and mobile. Some advanced visual effects may degrade gracefully
					on older browsers.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="lemon" id="feedback-and-contact"
		><div class="clause">
			<h2>Feedback and contact</h2>
			<div>
				<p>
					If you encounter an accessibility barrier, please email <a href="mailto:alec@alecj.com"
						>alec@alecj.com</a
					>. We aim to respond within 10 business days.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="wine" id="known-issues"
		><div class="clause">
			<h2>Known issues</h2>
			<div>
				<p>
					If any non‑compliant content is identified, we will document it here along with planned
					fixes and timelines.
				</p>
			</div>
		</div></Panel
	>
</Policy>
