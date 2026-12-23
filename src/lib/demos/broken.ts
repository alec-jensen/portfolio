/** Programs that don't compile, with exactly what the firescript compiler says about each. */
export const broken = [
	{
		name: 'Mixed types',
		file: 'convert.fire',
		text: 'It won’t turn a number into text by itself, but it tells you how to.',
		html: `apples: <i>int32</i> = <i>3</i>;
println(<i>"Apples: "</i> + apples);`,
		answer: `<b>ERROR</b> Cannot implicitly convert
  'int32' to 'string'; use
  '(value as string)' for
  explicit conversion
> println("Apples: " + apples);
                     ^`
	},
	{
		name: 'Too big',
		file: 'literal.fire',
		text: 'When it can already see that a number won’t fit, the program never gets to run.',
		html: `lives: <i>uint8</i> = <i>255u8</i> + <i>1u8</i>;`,
		answer: `<b>ERROR</b> Constant expression overflows
  type uint8: the result 256 is
  outside 0 to 255
> lives: uint8 = 255u8 + 1u8;
                       ^`
	},
	{
		name: 'Null',
		file: 'null.fire',
		text: 'A variable can only be null if its type says so.',
		html: `name: <i>string</i> = <b>null</b>;`,
		answer: `<b>ERROR</b> Cannot initialize non-nullable
  variable 'name' with null
> name: string = null;
  ^`
	},
	{
		name: 'Moved',
		file: 'moved.fire',
		text: 'The text belongs to b now, so a can’t be used anymore.',
		html: `a: <i>string</i> = <i>"fire"</i>;
b: <i>string</i> = <b>move</b> a;
println(a);`,
		answer: `<b>ERROR</b> Use-after-move error:
  variable 'a' was moved,
  cannot use it here
> println(a);
          ^`
	},
	{
		name: 'Borrowed',
		file: 'borrow.fire',
		text: 'A function that only borrowed a value can look at it, but can’t change it.',
		html: `<b>fn</b> rename(&amp;name: <i>string</i>) -> <i>void</i> {
    name = <i>"water"</i>;
}`,
		answer: `<b>ERROR</b> Cannot assign to borrowed
  parameter 'name'; a borrow is a
  read-only view of the caller's value
>     name = "water";
      ^`
	}
];
