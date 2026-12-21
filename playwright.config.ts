import type { PlaywrightTestConfig } from '@playwright/test';

const config: PlaywrightTestConfig = {
	webServer: {
		command: 'npm run build && npm run preview',
		port: 4173,
		timeout: 120_000
	},
	testDir: 'tests',
	fullyParallel: true,
	workers: 4,
	timeout: 30_000,
	use: { channel: 'chrome' }
};

export default config;
