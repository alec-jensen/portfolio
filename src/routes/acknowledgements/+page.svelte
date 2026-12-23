<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Acknowledgements · Alec Jensen</title>
	<meta name="description" content="Acknowledgements for alecj.com" />
</svelte:head>

<Policy mark="Thx" shape="drop" tone="amber" toy="thanks" longest={18}>
	<div class="top">
		<h1>Acknowledgements</h1>

		<p>These are the people and projects that this site and my other services depend on.</p>
		<p class="updated">Last updated: December 22, 2026</p>
	</div>

	<Panel tone="red" id="open-source"
		><div class="clause">
			<h2>Open source</h2>
			<div>
				<p>
					This site is built with <a href="https://svelte.dev">Svelte</a> and
					<a href="https://threejs.org">three.js</a>, and uses
					<a href="https://brm.io/matter-js/">Matter.js</a> for physics. Visits are counted with
					<a href="https://swetrix.com">Swetrix</a>, which doesn’t use cookies. The licenses of
					everything else are in the repository of each project.
				</p>
			</div>
		</div></Panel
	>

	<Panel tone="lemon" id="security-researchers"
		><div class="clause">
			<h2>Security researchers</h2>
			<div>
				<p>
					I credit people who report a vulnerability responsibly here, if they want me to. The
					<a href="/security">Security Policy</a> explains how to report one.
				</p>
			</div>
		</div></Panel
	>
</Policy>
