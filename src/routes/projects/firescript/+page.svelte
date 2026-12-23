<script lang="ts">
	import ProjectHead from '$lib/components/ProjectHead.svelte';
	import { badges } from '$lib/badges';
	import Topic from '$lib/components/Topic.svelte';
	import TopicPair from '$lib/components/TopicPair.svelte';
	import Code from '$lib/components/Code.svelte';
	import Stages from '$lib/components/Stages.svelte';
	import { broken } from '$lib/demos/broken';
	import Owner from '$lib/demos/Owner.svelte';

	// Everything the compiler says here is what it really says.
	// The whole program, as it was compiled and run.
	const search = `<b>import</b> @firescript/std.io.println;
<b>import</b> @firescript/std.types.Option;

<b>fn</b> search(&amp;list: <i>int32</i>[], target: <i>int32</i>) -> Option&lt;<i>int32</i>> {
    low: <i>int32</i> = <i>0</i>;
    high: <i>int32</i> = list.length() - <i>1</i>;

    <b>while</b> (low &lt;= high) {
        middle: <i>int32</i> = low + (high - low) / <i>2</i>;
        value: <i>int32</i> = list[middle];

        <b>if</b> (value == target) {
            <b>return</b> Option&lt;<i>int32</i>>.Some(middle);
        } <b>else</b> <b>if</b> (value &lt; target) {
            low = middle + <i>1</i>;
        } <b>else</b> {
            high = middle - <i>1</i>;
        }
    }
    <b>return</b> Option&lt;<i>int32</i>>.None();
}

primes: <i>int32</i>[] = [<i>2</i>, <i>3</i>, <i>5</i>, <i>7</i>, <i>11</i>, <i>13</i>, <i>17</i>, <i>19</i>];
found: Option&lt;<i>int32</i>> = search(primes, <i>13</i>);

<b>if</b> (found.isSome()) {
    index: <i>int32</i> = found.unwrapOr(-<i>1</i>);
    println(<i>"Found at index "</i> + (index <b>as</b> <i>string</i>));
} <b>else</b> {
    println(<i>"Not found"</i>);
}`;

	// Copied from what the compiler writes for this program at each step, and from the finished .exe.
	const stages = [
		{
			name: 'Source',
			file: 'lives.fire',
			text: 'A function that takes away one life. Nothing in it says what should happen at zero.',
			html: `<b>fn</b> loseLife(lives: <i>uint8</i>) -> <i>uint8</i> {
    <b>return</b> lives - <i>1u8</i>;
}`
		},
		{
			name: 'FIR',
			file: 'lives.fir',
			text: 'The first form keeps every type and spells out each step, which is where the compiler checks who owns each value.',
			html: `<b>function</b> @loseLife(lives: <i>uint8</i>) -> <i>uint8</i> {
  L0:
    %0 = loadvar.uint8 lives
    %1 = const.uint8 <i>1</i>
    %2 = binop <i>"-"</i>, %0, %1
    <b>ret</b> %2
}`
		},
		{
			name: 'FLIR',
			file: 'lives.flir',
			text: 'The second form is closer to the processor, and this is where the overflow check appears. If it fails, the program jumps to L1 and stops with an error.',
			html: `<b>func</b> @loseLife(lives: <i>u8</i>) -> <i>u8</i> {
  L0:
    %0 = slotload.u8 lives
    %1 = const.u8 <i>1</i>
    %2 = ovf_sub.u8 %0, %1
    <b>br</b> %2, L1, L2

  L1:
    ...
    <b>call</b>.void @impl_fs_rt_trap(%3, %4, %5, %6)
    <b>unreachable</b>

  L2:
    %7 = sub.u8 %0, %1
    <b>ret</b> %7
}`
		},
		{
			name: 'Assembly',
			file: 'lives.s',
			text: 'The check subtracts with more room than a uint8 has, then compares the result with its lowest byte. If they differ, the number didn’t fit.',
			html: `<b>movzx</b> eax, byte ptr [rbp<i>-16</i>]
<b>movzx</b> ecx, byte ptr [rbp<i>-24</i>]
<b>sub</b> rax, rcx
<b>mov</b> rdx, rax
<b>movzx</b> eax, al
<b>cmp</b> rax, rdx
<b>setne</b> al`
		},
		{
			name: 'Machine code',
			file: 'lives.exe',
			text: 'firescript’s own assembler turns those instructions into these bytes and writes them into the .exe.',
			html: `0f b6 45 f0
0f b6 4d e8
48 29 c8
48 89 c2
0f b6 c0
48 39 d0
0f 95 c0`
		}
	];

	const lives = `lives: <i>uint8</i> = <i>0u8</i>;
lives--;`;

	const trapped = `firescript runtime error:
  IntegerOverflow:
  subtraction on uint8`;
</script>

<ProjectHead
	blob={badges.firescript}
	title="firescript"
	description="Why Alec Jensen, who learned to code with Python, is building firescript, a stricter compiled language, and the decisions that follow from that."
	links={[
		{ href: 'https://firescript.alecj.com', label: 'Documentation' },
		{ href: 'https://github.com/alec-jensen/firescript', label: 'Source on GitHub' }
	]}
>
	<p>
		firescript is a compiled language I’m building because I like Python but wish it were stricter.</p
	>
	<p
		>Python is what I learned to code with and what I’m most comfortable in, but it lets a lot of
		mistakes through until the program runs. firescript is my attempt to fix that, and writing a
		language also seemed like fun and a good way to learn.</p
	>
</ProjectHead>

<Topic tone="amber" title="The parts I like" wide>
	<p>
		Besides making it stricter than Python, I’m building firescript out of the things I like most
		about the languages I’ve used.
	</p>
	{#snippet figure()}
		<ul class="from">
			<li>
				<h3>Python</h3>
				<p>
					I want firescript to be as easy to write as Python eventually, although it isn’t there
					yet.</p
				>
			</li>
			<li>
				<h3>Java</h3>
				<p>
					Classes, interfaces, and inheritance work much like they do in Java, because I like the
					way it handles objects.
				</p>
			</li>
			<li>
				<h3>C</h3>
				<p>
					The syntax is close to C and Java, and it compiles straight to machine code, because I
					want programs to run as fast as they do in C.
				</p>
			</li>
		</ul>
	{/snippet}
</Topic>

<Topic tone="dark" title="Binary search">
	<p>
		This is a complete firescript program, and it looks the way it does because of a few decisions
		that make mistakes harder to miss.
	</p>
	<ul class="choices">
		<li>
			<h3>A result can be missing</h3>
			<p
				>The number might not be in the list, so <code>search</code> returns an <code>Option</code>,
				which you can’t use as a number by accident. The only way to get the index out is
				<code>unwrapOr</code>, where you have to say what you want if nothing was found.</p
			>
		</li>
		<li>
			<h3>Borrowing is read-only</h3>
			<p>
				The <code>&amp;</code> means that <code>search</code> can look at the list without copying it,
				and isn’t able to change it.
			</p>
		</li>
		<li>
			<h3>Math can’t overflow silently</h3>
			<p>
				Many versions of this find the middle with <code>low + high</code>, which overflows on a
				very large list and gives a wrong index. firescript would stop there with an error.
			</p>
		</li>
		<li>
			<h3>Every index is checked</h3>
			<p>
				Reading past the end of the list also stops the program, where C could hand you whatever is
				next in memory.
			</p>
		</li>
	</ul>
	{#snippet figure()}
		<div class="program"><Code label="search.fire" html={search} /></div>
	{/snippet}
</Topic>

<Topic tone="lemon" title="From source to .exe" wide>
	<p
		>The compiler doesn’t go straight to machine code, because some checks are easier while the
		types are still there and others need to be close to the hardware. This follows one function
		through every step.</p
	>
	{#snippet figure()}
		<Stages {stages} label="Step of the compiler" />
	{/snippet}
</Topic>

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
		<Stages stages={broken} label="Programs that don’t compile" />
	{/snippet}
</Topic>

<Topic tone="sky" title="Errors instead of wrong answers">
	<p
		>A crash is easier to find and fix than a wrong value that has already spread, so firescript
		stops a program as soon as the math goes wrong. In C, subtracting one from an unsigned zero
		gives you the largest number that fits, and the program carries on with it.</p
	>
	<p>
		The rules of the language say what every operation does, with no undefined behavior like C has.
		That’s a promise about the language, and the compiler can still have bugs. If you do want
		numbers to wrap around, there are separate functions that say so by name.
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
		<Owner />
	{/snippet}
</Topic>

<TopicPair>
	<Topic tone="amber" title="No outside tools">
		<p
			>I want firescript to work without a C compiler or a linker, so it has its own assembler and
			writes the .exe itself. Most new languages use LLVM or generate C instead, which means you
			also need those tools.</p
		>
		<p>
			firescript is still in development, so the compiler is written in Python and only makes
			programs for 64-bit Windows. The runtime is already written in firescript, and the goal is for
			the compiler to be too. More than 600 small firescript programs test it, including many that
			have to be rejected.
		</p>
		<p>
			The binary search above compiles in about a quarter of a second on my computer, and the .exe
			runs by itself, using nothing but the <code>kernel32.dll</code> that comes with Windows.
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

<style>
	.choices {
		display: grid;
		gap: 22px;
		margin-top: 30px;
	}

	.choices h3 {
		margin-bottom: 0.35em;
	}

	.choices p {
		font-size: var(--small-text);
	}

	.from {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px;
	}

	.from li {
		padding: clamp(24px, 2.4vw, 40px);
		border-radius: var(--radius-in);
		background: var(--box);
		color: var(--box-text);
	}

	.from h3 {
		margin-bottom: 0.5em;
	}

	@media (max-width: 860px) {
		.from {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.program {
		display: grid;
		min-width: 0;
	}
</style>
