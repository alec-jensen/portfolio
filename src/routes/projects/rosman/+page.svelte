<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import Bars from '$lib/components/Bars.svelte';
	import Machines from '$lib/components/Machines.svelte';

	const up = [
		{
			name: 'Find the config',
			text: 'rosman looks for rosman.yml in this folder and the ones above it.'
		},
		{ name: 'Hash it', text: 'Everything that affects the image is hashed into its tag.' },
		{
			name: 'Get the image',
			text: 'A cached image is used if there is one, then the registry, then a build.'
		},
		{
			name: 'Set up networking',
			text: 'The DDS config is written, with a bridge network on Windows.'
		},
		{ name: 'Start', text: 'The container mounts your workspace and runs as your user.' }
	];

	const yml = `<u>ros_distro</u>: humble
<u>base_image</u>: nvidia/cuda:12.4.1-devel-ubuntu22.04
<u>gpu</u>: true
<u>devices</u>: ["/dev/video0"]
<u>setup_script</u>: docker/install_zed_sdk.sh`;

	const capture = String.raw`_CAPTURE_SCRIPT = <i>'env -0; printf "\\0\\0ROSMAN-LOGIN-ENV\\0\\0"; bash -lc "env -0"'</i>

...
delta = {
    key: value
    <b>for</b> key, value <b>in</b> login.items()
    <b>if</b> key <b>not in</b> _IGNORED <b>and</b> base.get(key) != value
}`;

	const relay = String.raw`relay = (
    f<i>"COMP_LINE={shlex.quote(inner_line)} COMP_POINT={len(inner_line)} "</i>
    f<i>"_ARGCOMPLETE=1 _ARGCOMPLETE_IFS=$'\\013' COMP_TYPE=9 "</i>
    f<i>"{inner[0]} 8>&1 9>&2 1>/dev/null 2>/dev/null"</i>
)`;

	const hash = `payload = <i>"|"</i>.join(
    [
        str(DOCKERFILE_TEMPLATE_VERSION),
        config.ros_distro,
        config.rmw_implementation,
        <i>","</i>.join(sorted(config.extra_apt_packages)),
        <i>","</i>.join(sorted(config.locked_apt_packages)),
        <i>","</i>.join(sorted(config.locked_pip_packages)),
        config.base_image <b>or</b> <i>""</i>,
        config.setup_script <b>or</b> <i>""</i>,
        _setup_script_digest(config),
    ]
)
<b>return</b> hashlib.sha256(payload.encode(<i>"utf-8"</i>)).hexdigest()[:12]`;

	const groups = `<b>for</b> device <b>in</b> devices:
    <b>try</b>:
        gid = os.stat(device).st_gid
    <b>except</b> OSError:
        <b>continue</b>
    <b>if</b> gid != <i>0</i> <b>and</b> gid <b>not in</b> groups:
        groups.append(gid)`;

	const start = `<b>cd</b> my-ros2-project
<b>rosman</b> init --distro humble
<b>rosman</b> topic list
<b>rosman</b> colcon build`;
</script>

<ProjectHead
	blob={badges.rosman}
	title="rosman"
	description="rosman runs any ROS 2 distro in Docker on Linux or Windows, and passes your commands through so it feels like it's installed."
	links={[{ href: 'https://github.com/alec-jensen/rosman', label: 'Source on GitHub' }]}
>
	<p>rosman lets you use any ROS 2 release on Linux or Windows as if it were installed there.</p>
	<p
		>Each release is tied to a specific Ubuntu version, so I wrote it to run the right one in Docker
		and forward your commands to it.</p
	>
</ProjectHead>

<Topic tone="wine" title="Using it" wide>
	<p
		>Projects don’t all use the same ROS release, so each repo gets a <code>rosman.yml</code> that
		names the one it needs, similar to an <code>.nvmrc</code>. You put <code>rosman</code> in front of
		the commands you’d normally run, and it builds and starts the container the first time you need it.</p
	>
	{#snippet figure()}
		<Flow steps={up} />
		<Code label="rosman.yml" html={yml} />
	{/snippet}
</Topic>

<Topic tone="amber" title="Making it fast" wide>
	<p
		>Every command goes through rosman, so any delay it adds is there every time. ROS needs its
		setup files sourced before a command works, which takes 200 to 400 ms, so rosman does it once
		per container and passes the resulting environment straight to <code>docker exec</code>.</p
	>
	<p
		>On Linux it also talks to the Docker socket directly and skips the YAML parser when the config
		hasn’t changed, which brought <code>rosman topic list</code> down from about 1.25 seconds to 0.65.
		After that I left out most of its checks when nothing has changed, which is what the chart compares.</p
	>
	{#snippet figure()}
		<Bars
			unit="ms"
			rows={[
				{ name: 'rosman before', value: 768 },
				{ name: 'rosman now', value: 600, mine: true },
				{ name: 'docker exec without rosman', value: 510 }
			]}
			note="ros2 topic list in a ROS 2 Humble container that was already running, median of 15 runs. rosman’s own share went from 258 to 90 ms."
		/>
		<Code label="exec_env.py" html={capture} />
	{/snippet}
</Topic>

<Topic tone="dark" title="Tab completion" wide>
	<p
		>Your shell runs on the host while the topic and node names only exist in the container, so
		rosman runs the completion that <code>ros2</code> and <code>colcon</code> already have inside the
		container and passes the results back.</p
	>
	{#snippet figure()}
		<Code label="completion.py" html={relay} />
	{/snippet}
</Topic>

<Topic tone="sky" title="Networking" wide>
	<p
		>ROS 2 nodes discover each other over multicast, which Docker Desktop doesn’t handle well, so
		rosman turns multicast off and generates a CycloneDDS peer list instead. Other computers can be
		added to that list in <code>rosman.yml</code>, so a laptop can talk to the robot on the same
		network.</p
	>
	<p
		>To check that it works, <code>rosman doctor --network-check</code> starts two containers and sends
		a message between them.</p
	>
	{#snippet figure()}
		<Machines />
	{/snippet}
</Topic>

<Topic tone="lemon" title="Sharing images">
	<p
		>Building an image takes a while, so a team with a shared registry only has to do it once. Each
		image is tagged with a hash of everything that goes into it, and everyone with the same config
		pulls the one that’s already there.</p
	>
	{#snippet figure()}
		<Code label="runtime_config.py" html={hash} />
	{/snippet}
</Topic>

<Topic tone="red" title="Cameras and other devices">
	<p
		>A container can only open a device if its user is in the group that owns it, and group numbers
		differ between distros: <code>video</code> is 44 on Ubuntu and 39 on Fedora. rosman reads the group
		number from each device on the host and adds the container’s user to it.</p
	>
	{#snippet figure()}
		<Code label="lifecycle.py" html={groups} />
	{/snippet}
</Topic>

<Topic tone="amber" title="Installing it">
	<p
		>There are packages for apt, dnf, and pacman, so it updates along with the rest of your system.
		On Windows it’s installed from source for now.</p
	>
	<p
		>Docker Desktop needs to be installed there, and usually runs on WSL 2 by itself. You only have
		to work with WSL directly for graphical apps like RViz and for USB devices. The
		<a href="https://alec-jensen.github.io/rosman/">documentation</a> has the steps for each system.</p
	>
	{#snippet figure()}
		<Code label="A new project" html={start} />
	{/snippet}
</Topic>
