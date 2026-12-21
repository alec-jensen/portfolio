<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';

	const up = [
		{
			name: 'Find the config',
			text: 'Walks up from the current folder to rosman.yml and validates it.'
		},
		{ name: 'Hash it', text: 'Everything that affects the image becomes one 12-character tag.' },
		{ name: 'Get the image', text: 'Use the cached one, else pull the team’s, else build it.' },
		{
			name: 'Wire the network',
			text: 'Writes a DDS peer list, plus a bridge network on Windows.'
		},
		{ name: 'Start', text: 'Workspace mounted, build output in volumes, running as you.' }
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
</script>

<ProjectHead
	blob={{ shape: 'arch', tone: 'sky', big: ['ROS 2'], small: 'nothing to install' }}
	title="rosman"
	description="rosman runs ROS 2 inside Docker so that it feels installed. How it keeps commands fast, completes them, connects nodes and shares images."
	links={[{ href: 'https://github.com/alec-jensen/rosman', label: 'Source on GitHub' }]}
>
	<p>
		Each ROS 2 release is tied to a version of Ubuntu. rosman lets a repo declare the one it needs,
		then forwards every command into a matching container, on Linux or Windows.
	</p>
</ProjectHead>

<Topic tone="amber" title="Skipping the shell" wide>
	<p>
		ROS only works in a shell that has sourced its setup files, and starting that shell costs 200 to
		400 ms per command. So rosman starts it once per container, compares the environment before and
		after, and hands the difference straight to <code>docker exec</code>.
	</p>
	<p>
		On Linux it also asks the Docker daemon about the container over its socket instead of starting
		the
		<code>docker</code> CLI, and never loads the YAML parser if your config hasn’t changed. Together
		this took a warm <code>rosman topic list</code> from about 1.25 seconds to 0.65.
	</p>
	{#snippet figure()}
		<Code label="exec_env.py" html={capture} />
	{/snippet}
</Topic>

<Topic tone="dark" title="Tab completion through the wall" wide>
	<p>
		Your shell runs on the host, but the topic and node names only exist inside the container.
		rosman doesn’t keep its own list of them.
	</p>
	<p>
		<code>ros2</code> and <code>colcon</code> already know how to complete themselves. rosman runs them
		inside the container with the variables that completion would set, and they print the candidates on
		file descriptor 8 instead of doing anything. Pressing Tab never starts or builds a container.
	</p>
	{#snippet figure()}
		<Code label="completion.py" html={relay} />
	{/snippet}
</Topic>

<Topic
	tone="sky"
	title="Discovery without multicast"
	blob={{ shape: 'square', tone: 'lemon', big: ['No', 'multicast'] }}
>
	<p>
		ROS 2 nodes normally find each other by multicast, which Docker Desktop handles badly. rosman
		turns it off and writes the CycloneDDS peer list itself. On Windows that is every container on a
		shared bridge network, by name. On Linux the containers use the host’s network, so it is just
		the loopback address.
	</p>
	<p>
		To reach another machine, you list it in <code>rosman.yml</code>. Both sides work out the same
		UDP ports from Cyclone’s own formula, with no handshake.
		<code>rosman doctor --network-check</code> starts two containers and passes a real message between
		them.
	</p>
</Topic>

<Topic tone="lemon" title="One image for the whole team">
	<p>
		The image tag is a hash of everything that goes into the image, including the contents of the
		setup script and not just its path. With a registry set, one person pushes and everyone whose
		config hashes the same pulls it.
	</p>
	<p>
		That only works if the image doesn’t depend on who built it. It has one fixed user inside, and
		your own user ID is applied when the container starts, so build output still belongs to you.
	</p>
	{#snippet figure()}
		<Code label="runtime_config.py" html={hash} />
	{/snippet}
</Topic>

<Topic tone="red" title="A camera it can open">
	<p>
		Passing a device into a container isn’t enough. Linux still checks which group owns it, and
		group names don’t carry across: <code>video</code> is 44 in an Ubuntu image and 39 on a Fedora host.
	</p>
	<p>So rosman reads the group number off each device and adds you to that too.</p>
	{#snippet figure()}
		<Code label="lifecycle.py" html={groups} />
	{/snippet}
</Topic>

<Topic tone="wine" title="One file in the repo" wide>
	<p>
		A <code>rosman.yml</code> does for ROS what <code>.nvmrc</code> does for Node. It names the distro,
		and optionally a base image, devices, a GPU and a setup script for anything apt can’t install.
	</p>
	<p>
		Then <code>rosman topic list</code> is <code>ros2 topic list</code> in the matching folder inside
		the container. rosman doesn’t reimplement the tools, so new subcommands work without an update, and
		the first command starts the container if you forgot.
	</p>
	{#snippet figure()}
		<Flow steps={up} />
		<Code label="rosman.yml" html={yml} />
	{/snippet}
</Topic>
