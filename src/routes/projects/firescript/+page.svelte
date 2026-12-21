<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import Topic from '$lib/components/Topic.svelte';
	import Flow from '$lib/components/Flow.svelte';
	import Code from '$lib/components/Code.svelte';
	import MachineCode from '$lib/components/MachineCode.svelte';

	const stages = [
		{ name: 'Parse', text: 'Lexer and parser, then imports get merged in.' },
		{ name: 'Check', text: 'Types, nullability, moves and borrows. Drops are inserted here.' },
		{ name: 'FIR', text: 'Still knows about types, ownership and generics.' },
		{ name: 'FLIR', text: 'Generics stamped out, stack slots and overflow branches explicit.' },
		{ name: 'x86-64', text: 'Its own assembler turns instructions into bytes.' },
		{ name: '.exe', text: 'Headers, sections and the import table, written by hand.' }
	];

	const branch = `a: <i>string</i> = <i>"fire"</i> + <i>"script"</i>;
<b>if</b> (take) {
    b: <i>string</i> = <b>move</b> a;
    println(b);
}`;

	const dropped = `a: <i>string</i> = <i>"fire"</i> + <i>"script"</i>;
<b>if</b> (take) {
    b: <i>string</i> = <b>move</b> a;
    println(b);
    drop(b);
} <b>else</b> {
    drop(a);
}`;

	const shift = `<b>fn</b> f128_shr1_lo(
    sig_hi: <i>uint64</i>,
    sig_lo: <i>uint64</i>
) -> <i>uint64</i> {
    <b>return</b> (sig_hi % <i>2u64</i>)
        * <i>9223372036854775808u64</i>
        + sig_lo / <i>2u64</i>;
}`;

	const borrowing = `<b>fn</b> g(&s: <i>string</i>)
    -> generator<<i>int32</i>> {
    <b>yield</b> s.length();
}

s: <i>string</i> = <i>"a"</i> + <i>"b"</i>;
it: generator<<i>int32</i>> = g(s);
s = <i>"c"</i> + <i>"d"</i>;
<b>for</b> (v: <i>int32</i> <b>in</b> it) {}`;

	const stopped = `<b>ERROR</b> Cannot assign to 's' while
  the generator 'it' borrows 's'
> s = "c" + "d";
  ^`;
</script>

<ProjectHead
	blob={{ shape: 'leaf', tone: 'lemon', big: ['No', 'LLVM'], small: 'or linker' }}
	title="firescript"
	description="firescript is a statically typed language with its own native compiler. How it writes .exe files, places drops, does quad floats, runs generators and checks itself."
	links={[
		{ href: 'https://firescript.alecj.com', label: 'Documentation' },
		{ href: 'https://github.com/alec-jensen/firescript', label: 'Source on GitHub' }
	]}
>
	<p>
		A statically typed language that compiles to native code. Memory is managed at compile time by
		ownership, and the whole toolchain down to the .exe is part of the project.
	</p>
</ProjectHead>

<Topic tone="red" title="No assembler, no linker" wide>
	<p>
		The compiler turns x86-64 instructions into bytes itself, then writes the .exe by hand: headers,
		sections and the import table. There’s no LLVM underneath, and compiling needs nothing but
		Python’s standard library.
	</p>
	<p>
		The assembler is checked byte for byte against GNU <code>as</code> across 87 instruction forms. The
		code it produces holds no absolute addresses, so Windows can load it anywhere without fixing anything
		up.
	</p>
	{#snippet figure()}
		<Flow steps={stages} />
	{/snippet}
</Topic>

<Topic tone="dark" title="Every line, down to the instruction" wide>
	<p>
		This is the compiler’s real output for one function. Pick a line on the left to see what it
		turns into.
	</p>
	<p>
		Every value gets its own stack slot, and instructions work through a few scratch registers. That
		makes the output easy to follow back to the source.
	</p>
	{#snippet figure()}
		<MachineCode />
	{/snippet}
</Topic>

<Topic tone="sky" title="The compiler writes the else">
	<p>
		Move a value inside an <code>if</code> and it still has to be freed when the branch isn’t taken.
		firescript keeps no flag at run time to remember which happened. The compiler puts the drop in
		whichever branch kept the value, and if there was no <code>else</code>, it makes one.
	</p>
	<p>
		A loop has nowhere to put it, so moving a value before one <code>break</code> while other ways out
		keep it is a compile error.
	</p>
	<p>
		There’s no garbage collector, and no lifetimes to write. A borrow can’t be stored in a field or
		returned.
	</p>
	{#snippet figure()}
		<Code label="What I write" html={branch} />
		<Code label="What the compiler builds" html={dropped} />
	{/snippet}
</Topic>

<Topic
	tone="wine"
	title="Quad floats, no bit shifts"
	blob={{ shape: 'circle', tone: 'amber', big: ['No', 'C'], small: 'underneath' }}
>
	<p>
		firescript has no bitwise or shift operators. Its 128-bit float is done in software anyway,
		using arithmetic on pairs of 64-bit integers. A shift right is a division by two, and the bit
		that falls out of the top half is put back into the bottom one by hand.
	</p>
	<p>
		Results round to nearest, ties to even. They’re checked bit for bit against a reference that
		works in exact fractions.
	</p>
	<p>
		The rest of the runtime is firescript too: the allocator, strings, number printing and files. A
		compiled program imports <code>kernel32.dll</code> and nothing else.
	</p>
	{#snippet figure()}
		<Code label="float128.fire" html={shift} />
	{/snippet}
</Topic>

<Topic tone="amber" title="Generators that stay on the stack">
	<p>
		A generator compiles to a struct and a function that jumps back to where it left off. The struct
		sits in the caller’s stack frame, so the generator itself never goes on the heap. One that loops
		over another keeps the inner struct inside its own.
	</p>
	<p>
		A stored generator can still be reading its arguments, so the borrow stays open as long as it
		does. Changing the string underneath it doesn’t compile.
	</p>
	{#snippet figure()}
		<Code label="stale.fire" html={borrowing} />
		<Code label="The compiler’s answer" html={stopped} />
	{/snippet}
</Topic>

<Topic
	tone="lemon"
	title="The compiler checks its own work"
	blob={{ shape: 'pill', tone: 'red', big: ['Trust', 'nobody'] }}
>
	<p>
		Before any machine code exists, a verifier works out ownership again from scratch, without
		looking at what the earlier checks concluded. A second one follows heap allocations through each
		function, looking for leaks, double frees and use after free.
	</p>
	<p>
		A fuzzer mutates the test programs every night. Each result has to be a working binary or a
		proper error message, so a verifier going off counts as a bug. Failing inputs get shrunk to
		something small enough to read.
	</p>
</Topic>
