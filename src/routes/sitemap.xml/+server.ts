import { posts } from '$lib/server/posts';

export const prerender = true;

/** Every page there is, by its file, so a new one is listed without anybody having to remember it. */
const files = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'));

export function GET() {
	const published = posts.filter((p) => !p.draft);
	const pages = files
		.map((file) => file.slice('/src/routes'.length, -'/+page.svelte'.length) || '/')
		// Posts are added below, and without any the blog has nothing to find.
		.filter((path) => !path.includes('[') && (path !== '/blog' || published.length))
		.sort();
	const urls = [
		...pages.map((path) => ({ path, date: '' })),
		...published.map(({ slug, date }) => ({ path: `/blog/${slug}`, date }))
	].map(
		({ path, date }) =>
			`\n\t<url>\n\t\t<loc>https://alecj.com${encodeURI(path)}</loc>${date && `\n\t\t<lastmod>${date}</lastmod>`}\n\t</url>`
	);
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}
</urlset>
`;
	return new Response(xml, { headers: { 'content-type': 'application/xml' } });
}
