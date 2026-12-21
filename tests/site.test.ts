import { expect, test } from '@playwright/test';

test('every page renders without errors', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	for (const path of [
		'/',
		'/projects',
		'/projects/firescript',
		'/projects/roboboat',
		'/projects/rosman',
		'/projects/homelab',
		'/projects/kidney-bot',
		'/projects/sofar',
		'/setup',
		'/blog',
		'/projects/hackathons',
		'/about',
		'/contact',
		'/legal',
		'/legal/law-enforcement',
		'/privacy',
		'/terms',
		'/security',
		'/accessibility',
		'/acknowledgements',
		'/ai'
	]) {
		await page.goto(path);
		await expect(page.locator('h1'), path).toHaveCount(1);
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

test('picking a source line shows the instructions it became', async ({ page }) => {
	await page.goto('/projects/firescript');
	// Not before the page has hydrated, or nothing is listening yet.
	await expect(page.locator('[data-waiting]')).not.toHaveCount(0);
	const output = page.getByLabel('x86-64 output');
	await page.getByRole('button', { name: 'return n;' }).hover();
	await expect(output.locator('.on').first()).toHaveText('.Lfibonacci_L2:');
	await expect(page.getByText('6 instructions')).toBeVisible();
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

test('an SOS finds another way round, and waits when there is none', async ({ page }) => {
	await page.goto('/projects/hackathons');
	const demo = page.locator('.demo', { has: page.getByRole('button', { name: /cell signal/ }) });
	const status = demo.getByRole('list');
	const phone = (n: number) => demo.getByRole('button', { name: new RegExp(`^Phone ${n},`) });
	await demo.getByRole('button', { name: /^Send (SOS|another)$/ }).click();
	await expect(status).toContainText('Delivered in 4 hops', { timeout: 15000 });
	await phone(2).click();
	await expect(status).toContainText('Delivered in 4 hops', { timeout: 15000 });
	await expect(phone(3)).toHaveAccessibleName(/has the message/);
	await phone(3).click();
	await expect(status).toContainText('1 phone holds it, waiting');
	await phone(2).click();
	await expect(status).toContainText('Delivered in 4 hops', { timeout: 15000 });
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
