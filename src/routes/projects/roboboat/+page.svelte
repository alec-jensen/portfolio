<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';

	const steps = [
		{ name: 'Sense', text: 'A Velodyne VLP-16 LiDAR, a stereo camera and an IMU.' },
		{ name: 'Detect', text: 'YOLO finds the buoys and ByteTrack follows them between frames.' },
		{ name: 'Cluster', text: 'DBSCAN groups the LiDAR points into objects.' },
		{ name: 'Match', text: 'Each detection is matched to a cluster by its angle.' },
		{ name: 'Map', text: 'Buoys are added, merged, and removed as the boat moves.' },
		{ name: 'Act', text: 'The current task reads the map and sets a velocity.' }
	];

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
	blob={{ shape: 'square', tone: 'amber', big: ['13'], small: 'kinds of buoy' }}
	title="RoboBoat"
	description="The buoy detection and mapping code I wrote for the MHS Seals RoboBoat team, with a demo you can drive around."
	links={[
		{ href: 'https://github.com/MHSeals/mhsboat_ctrl', label: 'Boat software' },
		{ href: 'https://github.com/MHSeals/buoy_model', label: 'Buoy model' }
	]}
>
	<p
		>RoboBoat is a competition for autonomous boats, which have to find their own way through a
		course of buoys.</p
	>
	<p
		>In high school I led software for <a href="https://github.com/MHSeals">MHS Seals</a> and wrote most
		of the perception code, which is how our boat finds the buoys, works out where they are, and remembers
		them while it drives.</p
	>
</ProjectHead>

<Topic tone="amber" title="Try it" wide>
	<p
		>Place some buoys and goals and press Navigate. The boat starts with an empty map, so it replans
		its route each time the camera and LiDAR find something new, including anything you drop in
		front of it on the way.</p
	>
	{#snippet figure()}
		<BoatCourse />
	{/snippet}
</Topic>

<Topic tone="sky" title="How it works" wide>
	<p
		>This is the pipeline from the 2025 boat, which runs on ROS 2 Humble. I wrote the detection
		model, the matching, the map, and most of the task code, while my teammates did most of the
		clustering, navigation, and controls.</p
	>
	{#snippet figure()}
		<Flow {steps} />
	{/snippet}
</Topic>

<Topic tone="red" title="The buoy model">
	<p
		>The boat has to recognize a buoy before it can steer around it, so I trained a YOLO11 model on
		13 classes, and it reached 96% precision and 94% recall. It’s open source so that other RoboBoat
		teams can use it, including <a href="https://github.com/RoboSub-UTD">UT Dallas</a>.</p
	>
	<p
		>Distant buoys are only a few pixels wide and look almost identical to the racquetballs that
		were also in the dataset, so I relabeled the racquetballs as buoys to improve detection at long
		range.</p
	>
	{#snippet figure()}
		<Code label="train.py" html={remap} />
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
