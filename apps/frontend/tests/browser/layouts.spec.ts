import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const catalog = 'http://127.0.0.1:6006';
const sizes = [320, 390, 768, 1024, 1440, 1920];
async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 1024 });
}
async function open(page: Page, area: string, theme = 'light', scale = 100) {
  await page.goto(
    catalog +
      '/iframe.html?playwright=1&id=layouts--' +
      area +
      '&viewMode=story&globals=appearance:' +
      theme +
      ';scale:' +
      scale +
      ';motion:reduce',
  );
  await expect(page.getByRole('main')).toHaveCount(1, { timeout: 20000 });
  await expect(page.locator('html')).toHaveAttribute('data-scale', String(scale));
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme.split('-')[0] ?? 'light');
  await expect(page.locator('html')).toHaveAttribute(
    'data-contrast',
    theme.endsWith('high') ? 'high' : 'normal',
  );
  await page.evaluate(() => document.fonts.ready);
}
async function audit(page: Page, scope?: string) {
  const axe = new AxeBuilder({ page });
  const result = await (scope ? axe.include(scope) : axe).analyze();
  console.log(
    'layout-axe',
    result.passes.length,
    result.incomplete.map((i) => i.id),
  );
  expect
    .soft(result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
    .toEqual([]);
}
async function fit(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect.soft(overflow, label).toBeLessThanOrEqual(0);
}
async function capture(page: Page, name: string) {
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: '../../docs/frontend/evidence/step-05/' + name + '.png',
    fullPage: true,
    animations: 'disabled',
  });
}
for (const area of ['public', 'citizen', 'municipal', 'platform']) {
  test('layout ' + area + ' em seis larguras', async ({ page }) => {
    test.setTimeout(120000);
    await resize(page, 1440);
    if (area === 'public') {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Portal público' })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
    } else await open(page, area);
    const admin = area === 'municipal' || area === 'platform';
    for (const width of sizes) {
      await resize(page, width);
      await fit(page, area + ' ' + width);
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('button', { name: 'Acessibilidade' })).toBeVisible();
      if (admin) await expect(page.getByRole('complementary')).toHaveCount(width < 1024 ? 0 : 1);
      if (width === 1440 || width === 390) {
        await capture(page, area + (width === 1440 ? '-desktop' : '-mobile'));
        await expect(page).toHaveScreenshot(area + '-' + width + '.png', {
          fullPage: true,
          animations: 'disabled',
        });
        await audit(page, area === 'public' ? undefined : '#storybook-root');
      }
    }
    await resize(page, 390);
    if (admin) {
      const trigger = page.getByRole('button', { name: 'Abrir navegação' });
      await trigger.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await capture(page, area + '-menu');
      await audit(page, '[role=dialog]');
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await trigger.click();
      await dialog.getByText('Auditoria', { exact: true }).click();
      await expect(dialog).not.toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Auditoria');
    }
    if (area === 'citizen') {
      const nav = page.getByRole('navigation', { name: 'Navegação do cidadão' });
      await nav.getByText('Perfil').click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Perfil');
      expect(
        await page.evaluate(
          () =>
            document.querySelector('main')!.getBoundingClientRect().bottom <=
            document.querySelector('nav')!.getBoundingClientRect().top,
        ),
      ).toBe(true);
    }
    if (area === 'public') {
      const trigger = page.getByRole('button', { name: 'Abrir navegação' });
      await trigger.click();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await trigger.click();
      await page.getByRole('link', { name: 'Serviços', exact: true }).click();
      await expect(page.locator('#servicos')).toBeFocused();
    }
  });
}
test('barra lateral e perfil com teclado', async ({ page }) => {
  await resize(page, 1440);
  await open(page, 'municipal');
  await page.keyboard.press('Tab');
  await expect(page.getByText('Pular para o conteúdo principal')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('button', { name: 'Recolher barra lateral' }).click();
  await expect(page.getByRole('button', { name: 'Expandir barra lateral' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  const nav = page.getByRole('navigation', { name: 'Navegação municipal' });
  await expect(nav.getByRole('button', { name: 'Visão geral' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await capture(page, 'municipal-recolhida');
  await expect(page).toHaveScreenshot('sidebar-recolhida.png', {
    fullPage: true,
    animations: 'disabled',
  });
  await audit(page, '#storybook-root');
  await nav.getByRole('button', { name: 'Agenda' }).press('Enter');
  await expect(page.getByRole('navigation', { name: 'Caminho de navegação' })).toContainText(
    'Agenda',
  );
  const profile = page.getByRole('button', { name: 'Perfil', exact: true });
  await profile.press('ArrowDown');
  await expect(page.getByRole('menuitem')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(profile).toBeFocused();
});
test('alto contraste, tema escuro, ampliação e preferências', async ({ page }) => {
  test.setTimeout(120000);
  await resize(page, 1440);
  for (const [mode, name] of [
    ['dark', 'administrativo-escuro'],
    ['light-high', 'administrativo-contraste'],
  ] as const) {
    await open(page, 'platform', mode);
    await capture(page, name);
    await expect(page).toHaveScreenshot(name + '.png', { fullPage: true, animations: 'disabled' });
    await audit(page, '#storybook-root');
  }
  for (const area of ['public', 'citizen', 'municipal', 'platform']) {
    await open(page, area, 'light', 200);
    for (const width of sizes) {
      await resize(page, width);
      await fit(page, area + ' 200% ' + width);
      if (width === 320) await audit(page, '#storybook-root');
      if (area === 'municipal' && width === 1440) await capture(page, 'texto-ampliado');
    }
    await page.getByRole('button', { name: 'Acessibilidade' }).click();
    await page.getByText('Alto contraste', { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => localStorage.getItem('gr.access'))).toBeNull();
  }
});
test('produção sem conteúdo de demonstração', async ({ page }) => {
  for (const path of ['/cidadao', '/secretaria/exemplo', '/plataforma']) {
    await page.goto('http://127.0.0.1:5192' + path + '?demo=true');
    await expect(page.getByRole('main')).toContainText('Acesso bloqueado');
    await expect(page.getByRole('navigation')).toHaveCount(0);
  }
});
