import type { Page } from '@playwright/test';

export const generating = process.env.npm_lifecycle_event === 'evidence';
export async function documentPage(page: Page, path: string, fullPage = true) {
  if (!generating) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, fullPage, animations: 'disabled' });
}
