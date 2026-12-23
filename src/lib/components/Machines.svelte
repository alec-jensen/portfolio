<script lang="ts">
	/** Two computers with rosman on them, one inside the other: the computer, the container, and what runs in there. */
	const machines = [
		{
			name: 'Laptop',
			system: 'Windows',
			ip: '192.168.1.50',
			peer: '192.168.1.51',
			runs: 'your nodes and tools'
		},
		{
			name: 'Robot',
			system: 'Ubuntu',
			ip: '192.168.1.51',
			peer: '192.168.1.50',
			runs: 'sensors and motors'
		}
	];
</script>

<div class="machines">
	{#each machines as { name, system, ip, peer, runs } (name)}
		<div class="computer">
			<h3>{name}</h3>
			<p>{system}, {ip}</p>
			<div class="container">
				<h4>rosman’s container</h4>
				<p>ROS 2 Humble with {runs}</p>
				<pre
					>domain_id: <i>5</i>
remote_peers: [<i>"{peer}"</i>]</pre
				>
			</div>
		</div>
	{/each}
	<p class="link"
		>CycloneDDS sends messages straight from one address to the other, without multicast.</p
	>
</div>

<style>
	.machines {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 14px;
	}

	.computer {
		position: relative;
		padding: clamp(18px, 2vw, 30px);
		padding-bottom: clamp(34px, 3vw, 48px);
		border-radius: var(--radius-in) var(--radius-in) 0 0;
		background: color-mix(in srgb, var(--box) 16%, transparent);
	}

	.container {
		margin-top: 18px;
		padding: clamp(18px, 1.8vw, 28px);
		border-radius: 24px;
		background: var(--box);
		color: var(--box-text);
	}

	h4 {
		margin: 0;
		font-size: 19px;
		font-weight: 750;
	}

	p {
		font-size: 17px;
		line-height: 1.4;
	}

	pre {
		margin-top: 14px;
		overflow-x: auto;
		font: 14px / 1.6 var(--code);
	}

	pre i {
		font-style: normal;
		color: var(--lemon);
	}

	/* The cable under both of them. */
	.link {
		grid-column: 1 / -1;
		max-width: none;
		margin-top: -16px;
		z-index: 1;
		padding: 16px 24px;
		border-radius: 24px;
		background: var(--lemon);
		color: var(--lemon-ink);
		font-weight: 650;
		text-align: center;
	}

	@media (max-width: 700px) {
		.machines {
			grid-template-columns: minmax(0, 1fr);
		}

		.computer + .computer {
			margin-top: 14px;
		}

		.computer:first-child {
			border-radius: var(--radius-in);
			padding-bottom: clamp(18px, 2vw, 30px);
		}
	}
</style>
