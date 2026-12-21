import { error } from '@sveltejs/kit';
import { posts } from '$lib/server/posts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => posts.map(({ slug }) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
	const at = posts.findIndex((p) => p.slug === params.slug);
	if (at < 0) error(404);
	return { post: posts[at], next: posts[(at + 1) % posts.length] };
};
