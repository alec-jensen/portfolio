<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import Perception from '$lib/components/Perception.svelte';
	import Code from '$lib/components/Code.svelte';
	import { develop, onView } from '$lib/motion';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';

	const angles = `fX = camera_data.img_width / (
    <i>2.0</i> * math.tan(math.radians(FOV_H / <i>2.0</i>))
)
fY = camera_data.img_height / (
    <i>2.0</i> * math.tan(math.radians(FOV_V / <i>2.0</i>))
)

theta = math.degrees(math.atan2(deltaX, fX))
phi = math.degrees(math.atan2(deltaY, fY))`;

	const remember = `theta = math.degrees(math.atan2(map_obj.y, map_obj.x))
phi = math.degrees(math.atan2(map_obj.z, map_obj.x))

coords = self.get_XYZ_coordinates(
    theta, phi, lidar_data, <i>"lidar"</i>
)
<b>if</b> coords <b>is None</b>:
    <b>continue</b>

x, y, z, _ = coords
...
map_obj.x = x
map_obj.y = y
map_obj.z = z
map_obj.last_seen = now`;

	const remap = `# Mapping them as buoys helps with detecting
# buoys from farther distances
REMAP_CLASSES = {
    <i>"blue_racquet_ball"</i>: <i>"blue_buoy"</i>,
    <i>"red_racquet_ball"</i>: <i>"red_buoy"</i>,
    <i>"yellow_racquet_ball"</i>: <i>"yellow_buoy"</i>,
}`;
</script>

<ProjectHead
	blob={badges.roboboat}
	title="RoboBoat"
	description="The buoy detection and mapping code I wrote for the MHS Seals RoboBoat team, with a demo you can drive around."
	links={[
		{ href: 'https://github.com/MHSeals/mhsboat_ctrl', label: 'Boat software' },
		{ href: 'https://github.com/MHSeals/buoy_model', label: 'Buoy model' },
		{ href: 'https://mhsroboboat.com', label: 'Team website' }
	]}
>
	<p
		>RoboBoat is a competition for autonomous boats, which have to find their own way through a
		course of buoys.</p
	>
	<p
		>In high school I led software for <a href="https://mhsroboboat.com">MHS Seals</a> and wrote most
		of the perception code, which is how our boat finds the buoys, works out where they are, and remembers
		them while it drives.</p
	>
	<p
		>I’m now on <a href="https://github.com/RoboSub-UTD">Galaxsea</a>, the RoboBoat team in UTD
		RoboSub, where I work on computer vision.</p
	>
</ProjectHead>

<Topic tone="amber" title="Try it" wide>
	<p
		>Place some buoys and goals and press Navigate. The boat starts with an empty map, so it replans
		its route each time the camera and LiDAR find something new, including anything you drop in
		front of it on the way. It’s a simplified version made for the browser, and not the software
		that runs on the real boat.</p
	>
	{#snippet figure()}
		<BoatCourse />
	{/snippet}
</Topic>

<Topic tone="wine" title="On the water" wide>
	<p
		>These are the boats that MHS Seals took to RoboBoat from 2024 to 2026. The cylinder on each one
		is the LiDAR, which measures how far away everything around it is.</p
	>
	{#snippet figure()}
		<!-- The clips have no sound, so there is nothing to caption. -->
		<div class="years">
			<div>
				<h3>2024</h3>
				<p>At the competition, and in a pool test that summer.</p>
				<img
					src="/images/roboboat-2024.webp"
					{@attach develop}
					alt="A black catamaran with “RoboBoat” painted on its side, a clear box of electronics, and a LiDAR at the front"
					width="960"
					height="540"
					loading="lazy"
				/>
				<!-- svelte-ignore a11y_media_has_caption -->
				<video
					src="/video/pool-test.mp4"
					poster="/video/pool-test.webp"
					aria-label="The 2024 boat drives across a swimming pool and turns at the far end."
					width="640"
					height="360"
					preload="none"
					muted
					loop
					playsinline
					controls
					{@attach onView}
				></video>
			</div>
			<div>
				<h3>2025</h3>
				<p
					>On the course, and at <a href="https://mhsroboboat.com/blog/2025-breakdown/"
						>the launch</a
					>.</p
				>
				<img
					src="/images/roboboat-2025.webp"
					{@attach develop}
					alt="A black catamaran with “Martin Seals” painted on its side, passing a tall red marker on calm water"
					width="960"
					height="540"
					loading="lazy"
				/>
				<img
					src="/images/roboboat-launch.webp"
					{@attach develop}
					alt="Three people launching the 2025 boat at the edge of the water, with the course’s buoys behind it"
					width="960"
					height="540"
					loading="lazy"
				/>
			</div>
			<div>
				<h3>2026</h3>
				<p>Up close, and passing through a gate.</p>
				<img
					src="/images/roboboat-2026.webp"
					{@attach develop}
					alt="A black catamaran with a white box of electronics, a LiDAR on a post, and two silver tubes at the front"
					width="960"
					height="540"
					loading="lazy"
				/>
				<!-- svelte-ignore a11y_media_has_caption -->
				<video
					src="/video/roboboat-2026.mp4"
					poster="/video/roboboat-2026.webp"
					aria-label="The 2026 boat drives between a red and a green marker, turns near a red buoy, and crosses open water."
					width="960"
					height="540"
					preload="none"
					muted
					loop
					playsinline
					controls
					{@attach onView}
				></video>
			</div>
		</div>
	{/snippet}
</Topic>

<Topic tone="sky" title="How it works" wide>
	<p
		>This is the pipeline from the 2025 boat, which runs on ROS 2 Humble with a Velodyne VLP-16
		LiDAR, a stereo camera, and an IMU. I wrote the detection model, the matching, the map, and most
		of the task code, while my teammates did most of the clustering, navigation, and controls.</p
	>
	{#snippet figure()}
		<Perception />
	{/snippet}
</Topic>

<Topic tone="red" title="The buoy model">
	<p
		>The boat has to recognize a buoy before it can steer around it, so we collected and labeled
		more than 18,000 images. I used them to train YOLO11s on 13 classes, starting from its
		pretrained weights, and it reached 96% precision, 94% recall, and a mAP50 of 96% on the
		validation images.</p
	>
	<p
		>Distant buoys are only a few pixels wide and look almost identical to the racquetballs that
		were also in the dataset, so I relabeled the racquetballs as buoys to improve detection at long
		range.</p
	>
	<p
		>The model is open source so that other teams can use it, including Galaxsea. Sharing our data
		was also part of why we won the <a href="https://mhsroboboat.com/blog/2025-breakdown/"
			>Data and Discovery award</a
		> in 2025.</p
	>
	{#snippet figure()}
		<Code label="train.py" html={remap} />
		<!-- Without sound, so there is nothing to caption. -->
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			src="/video/buoy-tracking.mp4"
			poster="/video/buoy-tracking.webp"
			aria-label="The boat’s own camera, with a box and a trail around each buoy the model is tracking. The boat drives toward the green one until it runs into it."
			width="944"
			height="528"
			preload="none"
			muted
			loop
			playsinline
			controls
			{@attach onView}
		></video>
	{/snippet}
</Topic>

<Topic tone="dark" title="Matching the camera to the LiDAR">
	<p
		>The camera can identify a buoy but can’t measure its distance, and the LiDAR measures distance
		but can’t tell what it’s looking at. To combine them, I convert the center of each detection
		into an angle and match it to the nearest LiDAR cluster within four degrees.</p
	>
	<p
		>I later moved the model onto a ZED stereo camera, which measures depth itself and doesn’t need
		the matching step.</p
	>
	{#snippet figure()}
		<Code label="sensors.py" html={angles} />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="Keeping track of buoys"
	blob={{ shape: 'circle', tone: 'red', big: ['360°'], small: 'LiDAR' }}
>
	<p
		>Because the LiDAR sees in every direction and the camera only faces forward, the boat uses
		LiDAR alone to update buoys that are already on the map, which lets it remember ones it has
		passed. A buoy that no sensor has confirmed for five seconds is removed.</p
	>
	{#snippet figure()}
		<Code label="sensors.py" html={remember} />
	{/snippet}
</Topic>

<style>
	img,
	video {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		border-radius: 28px;
	}

	/* A column for each year, with everything in it the same size. */
	.years {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 40px clamp(14px, 1.6vw, 24px);
	}

	.years > div {
		display: grid;
		grid-template-rows: auto 1fr;
		gap: 14px;
	}

	.years h3 {
		margin-bottom: -8px;
	}

	.years p {
		font-size: var(--small-text);
	}

	@media (max-width: 860px) {
		.years {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
