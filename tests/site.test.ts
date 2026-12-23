import { expect, test } from '@playwright/test';

test('the sitemap lists every page, and all of them render without errors', async ({
	page,
	request
}) => {
	const robots = await (await request.get('/robots.txt')).text();
	expect(robots).toContain('Sitemap: https://alecj.com/sitemap.xml');
	const xml = await (await request.get('/sitemap.xml')).text();
	const paths = [...xml.matchAll(/<loc>https:\/\/alecj\.com(\/.*?)<\/loc>/g)].map(
		([, path]) => path
	);
	expect(paths).toEqual(
		expect.arrayContaining(['/', '/projects', '/projects/firescript', '/legal/law-enforcement'])
	);
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	for (const path of new Set([...paths, '/blog'])) {
		await page.goto(path);
		await expect(page.locator('h1'), path).toHaveCount(1);
		const canonical = page.locator('link[rel=canonical]');
		await expect(canonical).toHaveAttribute('href', `https://alecj.com${path}`);
	}
	expect(errors).toEqual([]);
});

test('letter keys move between pages', async ({ page }) => {
	await page.goto('/');
	// The keys work once the page has hydrated, which is also when things below start waiting.
	await expect(page.locator('[data-waiting]')).not.toHaveCount(0);
	await page.keyboard.press('a');
	await expect(page).toHaveURL(/about$/);
	await page.keyboard.press('h');
	await expect(page).toHaveURL(/\/$/);
});

test('the hero always fits on screen', async ({ page }) => {
	for (const [width, height] of [
		[1905, 917],
		[1366, 650],
		[2560, 1300],
		[844, 390],
		[390, 664],
		[320, 568]
	]) {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		const text = await page.locator('.hero p').boundingBox();
		expect(text!.y + text!.height, `${width}x${height}`).toBeLessThanOrEqual(height);
	}
});

test('an SOS sent from the town on the page gets delivered', async ({ page }) => {
	// Without motion the demo goes straight to the result.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/projects/hackathons');
	const demo = page.locator('.demo', { has: page.getByRole('button', { name: 'Start over' }) });
	await expect(demo.locator('.lit')).toBeVisible();
	await demo.getByRole('button', { name: 'Start over' }).click();
	await expect(demo.getByText(/^Help arrived/)).toBeVisible();
});

test('scrolling to the bottom leaves nothing hidden', async ({ page }) => {
	await page.goto('/');
	const waiting = page.locator('[data-waiting]');
	await expect(waiting).not.toHaveCount(0);
	await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
	await expect(waiting).toHaveCount(0);
});

test('a hidden word works, and is not taken for a page shortcut', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('[data-waiting]')).not.toHaveCount(0);
	// The c alone would go to the contact page.
	await page.keyboard.type('coffee', { delay: 40 });
	await expect(page.getByText('1 of 16 found')).toBeVisible();
	await expect(page).toHaveURL(/\/$/);
});

test('a card opens into its page and back, and puts the headings back the way they were', async ({
	page
}) => {
	await page.goto('/projects');
	await expect(page.locator('[data-waiting]')).not.toHaveCount(0);
	await page.locator('main a[href="/projects/firescript"]').click();
	await expect(page.locator('h1')).toHaveText('firescript');
	await page.goBack();
	// Every letter has a box of its own while it flies.
	await expect(page.locator('h1')).toHaveText('Projects');
	await expect(page.locator('[style*="view-transition-name"]')).toHaveCount(0);
	await expect(page.locator('#firescript h2')).toHaveText('firescript');
	// They hang on the document, so anything left over would play again on the next change of page.
	const left = () =>
		page.evaluate(
			() =>
				document
					.getAnimations()
					.filter((a) =>
						(a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition')
					).length
		);
	await expect.poll(left).toBe(0);
});
