import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const extensionPath = resolve(__dirname, '..', '..', 'extension');

/**
 * Custom fixture that launches Chromium with the Auth Doctor extension loaded
 * and provides an `apiPage` pre-navigated to the extension's api.html.
 */
export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  apiPage: Page;
}>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        '--no-first-run',
        '--disable-default-apps',
      ],
    });
    await use(context);
    await context.close();
  },

  extensionId: async ({ context }, use) => {
    // Wait for the service worker to register
    let sw = context.serviceWorkers()[0];
    if (!sw) {
      sw = await context.waitForEvent('serviceworker');
    }
    // Extract extension ID from service worker URL
    const id = sw.url().split('/')[2];
    await use(id);
  },

  apiPage: async ({ context, extensionId }, use) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/api.html`);
    // Wait for the API script to finish initializing
    await page.waitForFunction(() => 'AuthDoctor' in window);
    await use(page);
    await page.close();
  },
});

export { expect } from '@playwright/test';
