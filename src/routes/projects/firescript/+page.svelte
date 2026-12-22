<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Code from '$lib/components/Code.svelte';

	// Everything the compiler says here is what it really says.
	const convert = `apples: <i>int32</i> = <i>3</i>;
println(<i>"Apples: "</i> + apples);`;

	const converted = `<b>ERROR</b> Cannot implicitly convert
  'int32' to 'string'; use
  '(value as string)' for
  explicit conversion
> println("Apples: " + apples);
                     ^`;

	const lives = `lives: <i>uint8</i> = <i>0u8</i>;
lives--;`;

	const trapped = `firescript runtime error:
  IntegerOverflow:
  subtraction on uint8`;

	const moved = `a: <i>string</i> = <i>"fire"</i>;
b: <i>string</i> = <b>move</b> a;
println(a);`;

	const gone = `<b>ERROR</b> Use-after-move error:
  variable 'a' was moved,
  cannot use it here
> println(a);
          ^`;
</script>

<ProjectHead
	blob={{ shape: 'leaf', tone: 'lemon', big: ['No', 'LLVM'], small: 'or linker' }}
	title="firescript"
	description="Why Alec Jensen is building firescript, a statically typed language that is meant to be simple, explicit and safe, and the decisions that follow from that."
	links={[
		{ href: 'https://firescript.alecj.com', label: 'Documentation' },
		{ href: 'https://github.com/alec-jensen/firescript', label: 'Source on GitHub' }
	]}
>
	<p>
		firescript is a programming language I started because writing one seemed like fun and a good
		way to learn.</p
	>
	<p
		>It’s compiled and statically typed, and I’m designing it to be simple, explicit, and safe, so
		that the compiler catches mistakes before a program ever runs.</p
	>
</ProjectHead>

<Topic tone="red" title="Explicit over implicit">
	<p
		>When a language converts values for you, you can’t see everything a program does by reading it.
		firescript never converts a value to another type on its own, even to put a number in a string,
		which takes a little more typing but makes the code easier to read and to reason about.</p
	>
	<p>
		The same rule applies in other places, so a variable can only be null if its type says so, and
		ownership is only given away where the code says <code>move</code>.
	</p>
	{#snippet figure()}
		<Code html={convert} />
		<Code label="What the compiler says" html={converted} />
	{/snippet}
</Topic>

<Topic tone="sky" title="Errors instead of wrong answers">
	<p
		>A crash is easier to find and fix than a wrong value that has already spread, so firescript
		stops a program as soon as the math goes wrong. In C, subtracting one from an unsigned zero
		gives you the largest number that fits, and the program carries on with it.</p
	>
	<p>
		There is no undefined behavior anywhere in the language, and if you do want numbers to wrap
		around, there are separate functions that say so by name.
	</p>
	{#snippet figure()}
		<Code html={lives} />
		<Code label="What happens when it runs" html={trapped} />
	{/snippet}
</Topic>

<Topic tone="wine" title="Memory safety without a garbage collector">
	<p>
		I wanted memory to be safe without anything running in the background to clean it up, so every
		value has one owner and the compiler works out where it gets freed.
	</p>
	<p>
		This is close to how Rust works, but simpler to learn, because you never have to write a
		lifetime. The tradeoff is that a borrowed value can’t be returned from a function or stored in a
		class.
	</p>
	{#snippet figure()}
		<Code html={moved} />
		<Code label="What the compiler says" html={gone} />
	{/snippet}
</Topic>

<TopicPair>
	<Topic tone="amber" title="No outside tools">
		<p
			>I want firescript to work without installing anything else, so it has its own assembler and
			writes the .exe itself. Most new languages use LLVM or generate C instead, which means you
			also need a C compiler or a linker.</p
		>
		<p>
			The runtime is already written in firescript, and the goal is for the compiler to be too,
			which will leave the whole toolchain built with the language itself.
		</p>
	</Topic>

	<Topic
		tone="lemon"
		title="The same result every time"
		blob={{ shape: 'square', tone: 'wine', big: ['=='] }}
	>
		<p
			>Two people who compile the same source should end up with the same program, so the output is
			always identical, byte for byte. Nothing in the compiler is allowed to depend on the time,
			random ordering, or anything else that changes between runs.</p
		>
		<p>
			These ideas are also written down in the
			<a href="https://firescript.alecj.com/firescript_philosophy/">firescript documentation</a>.
		</p>
	</Topic>
</TopicPair>
