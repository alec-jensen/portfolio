<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Accessibility · Alec Jensen</title>
	<meta name="description" content="Accessibility statement for alecj.com" />
</svelte:head>

<Policy mark="Aa" shape="circle" tone="lemon" toy="size">
	<div class="top">
		<h1>Accessibility Statement</h1>
		<p class="updated">Last updated: December 22, 2026</p>
	</div>

	<Panel tone="red" id="my-commitment"
		><div class="clause">
			<h2>My commitment</h2>
			<div>
				<p>
					I want everyone to be able to use this website, and I aim to meet WCAG 2.2 Level AA across
					key pages and features.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="sky" id="what-i-aim-for"
		><div class="clause">
			<h2>What I aim for</h2>
			<div>
				<p> These are what I design for. They are goals, and not the result of a formal audit. </p>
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
					>. I aim to respond within 10 business days.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="wine" id="known-issues"
		><div class="clause">
			<h2>Known issues</h2>
			<div>
				<p>
					If any non‑compliant content is identified, I will document it here along with planned
					fixes and timelines.
				</p>
			</div>
		</div></Panel
	>
</Policy>
