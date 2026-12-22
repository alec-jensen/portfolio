/** "Can I afford this?" becomes can-i-afford-this, for links to a part of a page. */
export const slug = (text: string) =>
	text
		.toLowerCase()
		.replace(/&\w+;|[’'"“”?!.,()]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
