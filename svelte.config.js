import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		// Every page is a plain file and nothing runs on a server. Cloudflare Pages is set to serve this folder, and
		// answers with 404.html when there is no such page.
		adapter: adapter({ pages: '.svelte-kit/cloudflare', fallback: '404.html' }),
		// With nothing but drafts there are no posts to make pages of.
		prerender: { handleUnseenRoutes: 'ignore' }
	}
};

export default config;
