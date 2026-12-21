import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import type { PageLoad } from './$types';

const bodies = import.meta.glob<{ default: Component }>('/src/posts/*.md');

export const load: PageLoad = async ({ data }) => {
	const body = bodies[`/src/posts/${data.post.slug}.md`];
	if (!body) error(404);
	return { ...data, Content: (await body()).default };
};
