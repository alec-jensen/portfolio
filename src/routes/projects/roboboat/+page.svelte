<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import BoatCourse from '$lib/demos/BoatCourse.svelte';

	const steps = [
		{ name: 'Sense', text: 'Velodyne VLP-16 LiDAR, a stereo camera, and an IMU.' },
		{ name: 'Detect', text: 'YOLO finds the buoys. ByteTrack follows them between frames.' },
		{ name: 'Cluster', text: 'DBSCAN groups LiDAR points into objects.' },
		{ name: 'Match', text: 'Each detection is paired with a cluster by angle.' },
		{ name: 'Map', text: 'Objects are kept, merged and expired as the boat moves.' },
		{ name: 'Act', text: 'The current task reads the map and sends a velocity.' }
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
	description="How the MHS Seals autonomous boat sees and maps buoys: YOLO detections, LiDAR clusters, angle matching and a live object map."
	links={[
		{ href: 'https://github.com/MHSeals/mhsboat_ctrl', label: 'Boat software' },
		{ href: 'https://github.com/MHSeals/buoy_model', label: 'Buoy model' }
	]}
>
	<p>
		RoboBoat courses are marked with coloured buoys, and nobody touches the controls during a run. I
		led software for <a href="https://github.com/MHSeals">MHS Seals</a>, a high school team, and
		wrote most of how the boat sees.
	</p>
</ProjectHead>

<Topic tone="amber" title="Try it" wide>
	<p>
		Place some buoys and goals, then hit Navigate. The boat doesn’t know where anything is when it
		sets off. LiDAR tells it that something is there, the camera tells it what.
	</p>
	<p>
		Every discovery goes on its map, and the route is worked out again from there. Drop a buoy in
		front of it and see what happens. It would rather you didn’t drop one on it.
	</p>
	{#snippet figure()}
		<BoatCourse />
	{/snippet}
</Topic>

<Topic tone="sky" title="From sensors to a decision" wide>
	<p> This is the 2025 boat, on ROS 2 Humble. The steps talk to each other over ROS topics. </p>
	<p>
		I wrote the detection model, the matching, the map and most of the task runner. The clustering,
		navigation and control side are mostly teammates’ work.
	</p>
	{#snippet figure()}
		<Flow {steps} />
	{/snippet}
</Topic>

<Topic tone="dark" title="A pixel isn’t a position">
	<p>
		The camera knows what something is but not where. The LiDAR knows where things are but not what.
		They have to be matched.
	</p>
	<p>
		A pinhole camera model turns the centre of each detection into two angles. Every LiDAR cluster
		gets the same two angles from its position. The nearest cluster wins, if it’s within four
		degrees both ways.
	</p>
	<p>
		I later moved the model into a ZED camera’s own pipeline. It measures depth from its two lenses
		and returns 3D positions with tracking IDs, so there is nothing to match.
	</p>
	{#snippet figure()}
		<Code label="sensors.py" html={angles} />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="Seen once is enough"
	blob={{ shape: 'circle', tone: 'red', big: ['Still', 'there'], small: 'behind you' }}
>
	<p>
		Once a buoy is on the map, the boat keeps looking for it with the LiDAR alone. Each frame it
		works out the angle the buoy should be at now, and if there is a cluster there, the buoy moves
		onto it.
	</p>
	<p>
		The LiDAR sees all the way round, so the buoy stays mapped after it leaves the camera’s view.
		Anything neither sensor confirms for five seconds is dropped.
	</p>
	{#snippet figure()}
		<Code label="sensors.py" html={remember} />
	{/snippet}
</Topic>

<Topic tone="red" title="Racquetballs make good buoys">
	<p>
		Far-off buoys are only a few pixels wide. The dataset also had racquetballs in it, and a small
		ball up close looks a lot like a big one far away. So I relabelled them as buoys.
	</p>
	<p>
		The model is built on YOLO11, knows 13 classes and reaches 96% precision and 94% recall, with an
		mAP50 of 96%.
	</p>
	<p>
		It’s open source, and other RoboBoat teams use it. <a href="https://github.com/RoboSub-UTD"
			>UT Dallas</a
		> is one of them.
	</p>
	{#snippet figure()}
		<Code label="train.py" html={remap} />
	{/snippet}
</Topic>
