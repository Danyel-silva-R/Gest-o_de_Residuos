import AxeBuilder from '@axe-core/playwright';
import { type Locator, type Page, expect, test } from '@playwright/test';
const server = 'http://127.0.0.1:6006';
const buttons = 'primitives-button--variantes';
const fields = 'forms-fields--conjunto';
const badges = 'data-display-elements--badge-example';
const panels = 'overlays-panels--conjunto';
const feedback = 'feedback-states--conjunto';

async function show(page: Page, id: string, mode = 'light', scale = 100) {
  await page.goto(
    server +
      '/iframe.html?playwright=1&id=' +
      id +
      '&viewMode=story&globals=appearance:' +
      mode +
      ';scale:' +
      scale +
      ';motion:reduce',
  );
  await expect(page.locator('#storybook-root .catalog')).toBeVisible({ timeout: 25000 });
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', mode.startsWith('light') ? 'light' : 'dark');
  await expect(root).toHaveAttribute('data-contrast', mode.endsWith('high') ? 'high' : 'normal');
  await expect(root).toHaveAttribute('data-scale', String(scale));
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function capture(page: Page, name: string) {
  await page.screenshot({
    path: '../../docs/frontend/evidence/step-04/' + name + '.png',
    fullPage: true,
    animations: 'disabled',
  });
}
async function contrast(
  item: Locator,
  key: string,
  property: 'color' | 'outlineColor' | 'borderTopColor' = 'color',
) {
  const ratio = await item.evaluate((el, property) => {
    const css = getComputedStyle(el);
    function luminance(color: string) {
      const rgb = color.match(/[0-9.]+/g)?.slice(0, 3);
      if (!color.startsWith('rgb') || rgb?.length !== 3 || color.startsWith('rgba'))
        throw Error('Cor não opaca: ' + color);
      return rgb.reduce((sum, c, i) => {
        const n = Number(c) / 255;
        return (
          sum +
          ([0.2126, 0.7152, 0.0722][i] ?? 0) *
            (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
        );
      }, 0.05);
    }
    const a = luminance(css[property]),
      b = luminance(css.backgroundColor);
    return Math.max(a, b) / Math.min(a, b);
  }, property);
  console.log('contraste', key, ratio.toFixed(2));
  expect(ratio, key).toBeGreaterThanOrEqual(property === 'color' ? 4.5 : 3);
}
async function audit(page: Page, selector = '#storybook-root') {
  const report = await new AxeBuilder({ page }).include(selector).analyze();
  console.log(
    'axe',
    selector,
    report.passes.length,
    'incomplete',
    report.incomplete.map((i) => i.id),
  );
  expect
    .soft(report.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
    .toEqual([]);
}
for (const [mode, width] of [
  ['light', 1440],
  ['dark', 768],
  ['light-high', 390],
  ['dark-high', 320],
] as const) {
  test('biblioteca ' + mode + ' ' + width, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 900 });
    await show(page, buttons, mode);
    const primary = page.getByRole('button', { name: 'Principal' });
    expect(await page.evaluate(() => localStorage.getItem('gr.theme'))).toBeNull();
    if (mode === 'light') await capture(page, 'botoes');
    if (mode === 'dark-high') await capture(page, 'alto-contraste');
    await expect(page.locator('.board')).toHaveScreenshot('botoes-' + mode + '.png', {
      animations: 'disabled',
    });
    await contrast(page.getByText('Indisponível'), 'desabilitado');
    await primary.hover();
    await contrast(primary, 'hover');
    await audit(page);
    await primary.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Secundário' })).toBeFocused();
    await page.getByRole('button', { name: 'Excluir' }).hover();
    await page.mouse.down();
    await contrast(page.getByRole('button', { name: 'Excluir' }), 'destrutivo ativo');
    await audit(page);
    await page.mouse.up();
    await show(page, fields, mode);
    const field = page.getByRole('textbox', { name: /Título/ });
    await page.keyboard.press('Tab');
    await field.focus();
    await contrast(field, 'foco', 'outlineColor');
    await contrast(
      page.getByRole('textbox', { name: 'Identificador' }),
      'inválido',
      'borderTopColor',
    );
    await audit(page);
    if (mode === 'light') await capture(page, 'campos');
    if (mode === 'light-high') await capture(page, 'mobile');
    await show(page, badges, mode);
    for (const tag of await page.locator('.samples span').all()) await contrast(tag, 'badge');
    await audit(page);
    if (mode === 'light') await capture(page, 'badges');
    await show(page, feedback, mode);
    await audit(page);
    if (mode === 'light') await capture(page, 'feedback');
    await show(page, panels, mode);
    const trigger = page.getByRole('button', { name: 'Abrir diálogo' });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Fechar' })).toBeFocused();
    await expect(dialog).toHaveCSS(
      'background-color',
      await page.evaluate(
        () => getComputedStyle(document.querySelector('.examples')!).backgroundColor,
      ),
    );
    await audit(page, '[role=dialog]');
    if (mode === 'light') await capture(page, 'dialog');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.getByRole('button', { name: 'Descartar' }).click();
    await expect(page.getByText('Cancelar')).toBeFocused();
    await page.keyboard.press('Escape');
    await show(page, panels, mode, 200);
    await page.getByText('Abrir painel').click();
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByText(/Seção 8/).scrollIntoViewIfNeeded();
    await expect(dialog.getByText(/Seção 8/)).toBeInViewport();
    await page.keyboard.press('Escape');
    await show(page, fields, mode, 200);
    if (mode === 'dark') await capture(page, 'texto-ampliado');
  });
}
test('interação de seleção, menus e avisos', async ({ page }) => {
  await show(page, fields);
  await page.getByRole('switch').click();
  await expect(page.getByRole('switch')).not.toBeChecked();
  await page.getByRole('combobox').selectOption({ label: 'Texto' });
  await expect(page.getByRole('combobox')).toHaveValue('Texto');
  await show(page, 'navigation-patterns--tabs-example');
  await page.getByRole('tab').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Detalhes');
  await contrast(page.getByRole('tab', { selected: true }), 'selecionado');
  await audit(page);
  await show(page, 'navigation-patterns--dropdown-menu-example');
  await page.getByRole('button').press('ArrowDown');
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Copiar');
  await show(page, 'feedback-states--toast-example');
  await page.getByText('Mostrar aviso').click();
  await page.getByLabel('Fechar aviso').click();
  await expect(page.getByLabel('Fechar aviso')).toHaveCount(0);
  await page.emulateMedia({ forcedColors: 'active' });
  await show(page, buttons);
  await page.keyboard.press('Tab');
  await expect(page.getByText('Principal')).toBeFocused();
});
test('catálogo com barra de ferramentas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  for (const mode of ['light', 'dark']) {
    await page.goto(server + '/?path=/story/' + buttons + '&globals=appearance:' + mode);
    const frame = page.frameLocator('#storybook-preview-iframe');
    await expect(frame.getByText('Principal', { exact: true })).toBeVisible({ timeout: 20000 });
    await expect(frame.locator('html')).toHaveAttribute('data-theme', mode);
    await frame.locator('body').evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    await capture(page, 'catalogo-' + mode);
  }
});
