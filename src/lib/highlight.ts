const WORDS: Record<string, string> = {
	firescript:
		'import from fn return if else elif while for in class struct unique public private move as const break continue true false null new this static generic mut',
	Python:
		'import from def return if else elif while for in class as with not and or is None True False lambda break continue pass yield global nonlocal try except finally raise assert del print'
};
const TYPES =
	/^(u?int(8|16|32|64|128)|float(32|64|128)?|string|str|bool|char|void|int|list|dict|set|tuple|range|len|File|FileResult)$/;
const escape = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Colours for the code blocks: `<b>` for keywords, `<i>` for strings, types and numbers, `<u>` for comments. */
export function highlight(code: string, language: string) {
	const words = new Set((WORDS[language] ?? WORDS.Python).split(' '));
	const comment = language === 'Python' ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
	const token = new RegExp(
		`(${comment})|("""[\\s\\S]*?"""|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|(\\b\\d[\\w.]*\\b)|([A-Za-z_]\\w*)|([\\s\\S])`,
		'g'
	);
	return code.replace(token, (all, note, text, number, word) => {
		const safe = escape(all);
		if (note) return `<u>${safe}</u>`;
		if (text || number) return `<i>${safe}</i>`;
		if (word && words.has(word)) return `<b>${safe}</b>`;
		if (word && TYPES.test(word)) return `<i>${safe}</i>`;
		return safe;
	});
}
