import { posts } from '$lib/server/posts';

export const prerender = true;

const escape = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET() {
	const items = posts
		.filter((p) => !p.draft)
		.map(
			(p) => `
		<item>
			<title>${escape(p.title)}</title>
			<link>https://alecj.com/blog/${p.slug}</link>
			<guid>https://alecj.com/blog/${p.slug}</guid>
			<pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate>
			<description>${escape(p.summary)}</description>
		</item>`
		)
		.join('');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
	<channel>
		<title>Alec Jensen</title>
		<link>https://alecj.com/blog</link>
		<description>How the things I build work.</description>${items}
	</channel>
</rss>
`;
	return new Response(xml, { headers: { 'content-type': 'application/rss+xml' } });
}
