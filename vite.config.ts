import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';
import { highlight } from './src/lib/highlight';

const NAMES: Record<string, string> = { python: 'Python', py: 'Python', fire: 'firescript' };

export default defineConfig({
	plugins: [
		// Blog posts. Code gets the same colours as every other code block on the site.
		mdsvex({
			extensions: ['.md'],
			highlight: (code, info) =>
				`<pre tabindex="0"><code>${highlight(code.trimEnd(), NAMES[info.lang ?? ''] ?? info.lang ?? '')}</code></pre>`
		}),
		sveltekit()
	]
});
