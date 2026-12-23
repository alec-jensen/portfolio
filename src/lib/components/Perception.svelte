<script lang="ts">
	/**
	 * How the boat turns what it senses into where it goes. Two paths, one for each sensor, that meet in the middle, and
	 * a shortcut for what the camera can't see anymore.
	 */
</script>

<div class="map">
	<div class="lane camera">
		<div class="box"><strong>Camera</strong><span>A picture of what’s ahead.</span></div>
		<div class="box"
			><strong>Detect</strong><span
				>YOLO finds the buoys and ByteTrack follows them between frames.</span
			></div
		>
	</div>
	<div class="lane lidar">
		<div class="box"><strong>LiDAR</strong><span>Distances all the way around the boat.</span></div>
		<div class="box"
			><strong>Cluster</strong><span>DBSCAN groups the points into objects.</span></div
		>
	</div>
	<div class="box match"
		><strong>Match</strong><span
			>The angle says which object is which buoy, so now each one has a color and a distance.</span
		></div
	>
	<div class="box keep"
		><strong>Map</strong><span>Buoys are added, merged, and removed as the boat moves.</span></div
	>
	<div class="box act"
		><strong>Act</strong><span>The current task reads the map and sets a velocity.</span></div
	>
	<p class="past"
		>Buoys the boat has already passed are kept up to date by the LiDAR alone, because the camera
		only faces forward.</p
	>
</div>

<style>
	.map {
		display: grid;
		grid-template-columns: minmax(0, 2.3fr) repeat(3, minmax(0, 1fr));
		grid-template-rows: auto auto auto;
		gap: 14px;
	}

	.lane {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14px;
	}

	.lidar {
		grid-row: 2;
	}

	.match,
	.keep,
	.act {
		grid-row: 1 / span 2;
	}

	.box {
		position: relative;
		display: grid;
		align-content: start;
		gap: 8px;
		padding: 22px 22px 24px;
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	.match {
		padding-top: 54px;
		border-radius: 90px 90px var(--radius-in) var(--radius-in);
	}

	strong {
		font-size: clamp(20px, 1.35vw, 25px);
		font-weight: 750;
		line-height: 1.12;
	}

	span {
		font-size: clamp(15.5px, 1vw, 18px);
		line-height: 1.42;
		opacity: 0.86;
	}

	/* The joint to whatever comes next. */
	.box:not(.act)::after {
		content: '';
		position: absolute;
		top: 50%;
		right: -15px;
		width: 16px;
		height: 22px;
		margin-top: -11px;
		background: var(--box);
	}

	/* From the LiDAR, under the match, straight to the map. */
	.past {
		grid-column: 1 / 4;
		max-width: none;
		padding: 15px 24px;
		border-radius: 0 0 24px 24px;
		border: 3px solid var(--box);
		border-top: 0;
		margin-top: -14px;
		padding-top: 22px;
		font-size: 17px;
		line-height: 1.35;
	}

	@media (max-width: 1000px) {
		.map,
		.lane {
			grid-template-columns: minmax(0, 1fr);
		}

		.lidar,
		.match,
		.keep,
		.act {
			grid-row: auto;
		}

		.match {
			padding-top: 22px;
			border-radius: var(--radius-in);
		}

		/* Two sensors, one after the other, but not one into the other. */
		.camera .box:last-child::after {
			display: none;
		}

		.box:not(.act)::after {
			top: auto;
			bottom: -15px;
			right: auto;
			left: 40px;
			width: 22px;
			height: 16px;
		}

		.past {
			grid-column: 1;
			margin-top: 0;
			border-top: 3px solid var(--box);
			border-radius: 24px;
			padding-top: 15px;
		}
	}
</style>
