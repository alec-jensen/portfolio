import { dev } from '$app/environment';

export interface Post {
	slug: string;
	title: string;
	/** Like 2027-01-31. */
	date: string;
	summary: string;
	/** Drafts can only be seen while developing. */
	draft: boolean;
	minutes: number;
}

/** Only the text: a post that doesn't compile must not take the list, or the rest of the site, down with it. */
const texts = import.meta.glob<string>('/src/posts/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

function read(path: string, text: string): Post {
	const [, head = '', body = text] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text) ?? [];
	const field = (name: string) =>
		new RegExp(`^${name}:\\s*(.*)$`, 'm')
			.exec(head)?.[1]
			.trim()
			.replace(/^(['"])(.*)\1$/, '$2') ?? '';
	return {
		slug: path.split('/').pop()!.replace(/\.md$/, ''),
		title: field('title'),
		date: field('date'),
		summary: field('summary'),
		draft: field('draft') === 'true',
		minutes: Math.max(1, Math.round(body.split(/\s+/).length / 220))
	};
}

/** Newest first. */
export const posts = Object.entries(texts)
	.map(([path, text]) => read(path, text))
	.filter((post) => dev || !post.draft)
	.sort((a, b) => b.date.localeCompare(a.date));
