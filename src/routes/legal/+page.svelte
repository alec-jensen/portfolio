<script lang="ts">
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Legal and Policies · Alec Jensen</title>
	<meta name="description" content="Policy and legal pages for Alec Jensen Development" />
</svelte:head>

<Policy mark="§" shape="drop" tone="cream">
	<div class="top">
		<h1>Legal and Policies</h1>
		<p>
			Find all policy and legal pages for alecj.com, alecj.tk, 3ln.me, jensenphoto.net, and all
			other associated web properties in one place.
		</p>
	</div>

	<ul class="pair index">
		<li><a href="/terms">Terms of Service</a> • Contract terms for using this site.</li>
		<li>
			<a href="/privacy">Privacy Policy</a> • What we collect, how we use it, and your rights.
		</li>
		<li>
			<a href="/security">Security Policy</a> • Testing guidelines and safe harbor for researchers.
		</li>
		<li><a href="/accessibility">Accessibility</a> • Our WCAG 2.2 AA commitment and contact.</li>
		<li>
			<a href="/legal/law-enforcement">Law Enforcement Guidelines</a> • Process and requirements.
		</li>
		<li><a href="/ai">AI Transparency</a> • How kidney bot works and data use.</li>
		<li><a href="/acknowledgements">Acknowledgements</a> • Credits and thanks.</li>
	</ul>

	<p>For additional questions, please <a href="/contact">contact us</a>.</p>
</Policy>
