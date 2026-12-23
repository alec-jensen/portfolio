<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Law Enforcement Guidelines · Alec Jensen</title>
	<meta name="description" content="Law enforcement guidelines for services run by Alec Jensen" />
</svelte:head>

<Policy mark="#" shape="square" tone="cream">
	<div class="top">
		<h1>Law Enforcement Guidelines</h1>
		<p class="updated">Last updated: December 22, 2026</p>
	</div>

	<Panel tone="dark" id="about-the-data"
		><div class="clause">
			<h2>What there is</h2>
			<div>
				<p>
					I keep very little data. Security logs may be processed by hosting and security providers,
					and kidney bot’s settings and moderation records are stored in a database. The
					<a href="/privacy">Privacy Policy</a> lists all of it and how long it is kept.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="lemon" id="requests"
		><div class="clause">
			<h2>Requests</h2>
			<div>
				<p>
					I require valid legal process, such as a subpoena, court order, or warrant, before I
					disclose anything that isn’t public. I am based in the United States, so requests from
					other countries generally have to come through a treaty process.
				</p>
				<p>
					If someone is in immediate danger, explain the emergency, the data you need, and why there
					isn’t time for the normal process. I will also consider properly served requests to
					preserve existing records.
				</p>
				<p>
					I notify the people affected unless the law forbids it or I believe in good faith that
					telling them would put someone at risk.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="wine" id="contact"
		><div class="clause">
			<h2>Contact</h2>
			<div>
				<p>
					Email <a href="mailto:alec@alecj.com">alec@alecj.com</a> from an official address with the scope
					and legal basis of the request. I may ask you to verify it.
				</p>
			</div>
		</div></Panel
	>
</Policy>
