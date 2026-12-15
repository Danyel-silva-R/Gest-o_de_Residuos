import { existsSync, readFileSync, readdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const path = '/dev/design-system';
const preview = 'http://127.0.0.1:5192';
const capture = async (page: Page, name: string, fullPage = true) => {
  const path = '../../docs/frontend/evidence/step-03/' + name + '.png';
  if (existsSync(path)) return;
  await page.screenshot({
    path,
    fullPage,
    animations: 'disabled',
  });
};
async function open(page: Page) {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: 'Fundamentos visuais' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts).some((f) => f.family.includes('Inter') && f.status === 'loaded'),
    ),
  ).toBe(true);
}
async function menu(page: Page) {
  await page.getByRole('button', { name: 'Acessibilidade' }).click();
  return page.getByRole('dialog');
}
async function audit(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  console.log(
    'axe',
    result.passes.length,
    'aprovadas',
    result.incomplete.map((r) => r.id),
    'inconclusivas',
  );
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
}
async function reflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
test('rotas públicas e áreas bloqueadas', async ({ page }) => {
  for (const [url, title] of [
    ['/', 'Portal público'],
    ['/login', 'Entrar'],
    ['/cadastro', 'Criar conta'],
  ] as const) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
  for (const url of ['/cidadao', '/secretaria/tucurui', '/plataforma']) {
    await page.goto(url + '?demo=true');
    await expect(page.getByRole('main')).toContainText('Acesso bloqueado');
  }
});
test('preview sem galeria ou módulo de demonstração', async ({ page }) => {
  await page.goto(preview);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Portal público');
  await page.goto(preview + path);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página não encontrada');
  for (const f of readdirSync('dist/assets').filter((f) => /\.(css|js)$/.test(f)))
    expect(
      readFileSync('dist/assets/' + f, 'utf8').match(
        /Fundamentos visuais|dev\/design-system|gallery-grid/g,
      ),
    ).toBeNull();
});
test('teclado, salto, preferências e restauração', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByText(/Pular para/)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const trigger = page.getByRole('button', { name: 'Acessibilidade' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Fechar' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  await dialog.getByText('Alto contraste').click();
  await dialog.getByText('Reduzir animações').click();
  const root = page.locator('html');
  for (const value of ['112.5', '125', '150', '200']) {
    await dialog.getByLabel('Aumentar texto').click();
    await expect(root).toHaveAttribute('data-scale', value);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.reload();
  for (const [key, v] of Object.entries({
    theme: 'dark',
    contrast: 'high',
    scale: '200',
    motion: 'reduce',
  }))
    await expect(root).toHaveAttribute('data-' + key, v);
  await menu(page);
  await dialog.getByLabel('Diminuir texto').click();
  await expect(root).toHaveAttribute('data-scale', '150');
  await dialog.getByText('Texto padrão').click();
  await expect(root).toHaveAttribute('data-scale', '100');
  await dialog.getByText(/Restaurar todas/).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Sistema' })).toBeChecked();
  for (const [key, v] of Object.entries({
    theme: 'light',
    contrast: 'normal',
    scale: '100',
    motion: 'normal',
  }))
    await expect(root).toHaveAttribute('data-' + key, v);
});
test('preferências do sistema e cores forçadas', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce', contrast: 'more' });
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await expect(page.getByRole('button', { name: 'Acessibilidade' })).toHaveCSS(
    'transition-duration',
    '0s',
  );
  await page.emulateMedia({ forcedColors: 'active' });
  await expect((await menu(page)).getByLabel('Fechar')).toBeVisible();
});

for (const theme of ['Claro', 'Escuro'])
  for (const high of [false, true]) {
    test('contraste e axe ' + theme + ' alto=' + high, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 960 });
      await open(page);
      await page.getByText(theme, { exact: true }).first().click();
      if (high) {
        const dialog = await menu(page);
        await dialog.getByText('Alto contraste').click();
        await page.keyboard.press('Escape');
      }
      await page.mouse.move(0, 0);
      await page.evaluate(async () => {
        await Promise.all(document.getAnimations().map((animation) => animation.finished));
      });
      if (!high || theme === 'Claro')
        await capture(page, 'desktop-' + (high ? 'alto-contraste' : theme.toLowerCase()));
      const ratios = await page.evaluate(() => {
        const styles = getComputedStyle(document.documentElement);
        function luminance(token: string) {
          const color = styles.getPropertyValue('--' + token).trim();
          const channels = color.slice(1).match(/../g);
          if (!channels || channels.length !== 3) throw Error(token + color);
          return channels.reduce((sum, channel, i) => {
            const n = parseInt(channel, 16) / 255;
            return (
              sum +
              (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4) *
                ([0.2126, 0.7152, 0.0722][i] ?? 0)
            );
          }, 0);
        }
        function ratio(first: string, second: string) {
          const a = luminance(first),
            b = luminance(second);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        }
        return {
          text: ratio('foreground', 'background'),
          muted: ratio('muted-foreground', 'surface'),
          button: ratio('primary', 'primary-foreground'),
          hover: ratio('primary-hover', 'primary-foreground'),
          accent: ratio('primary', 'primary-subtle'),
          focus: ratio('focus', 'surface'),
          input: ratio('input', 'surface'),
        };
      });
      console.log('razões', JSON.stringify(ratios));
      for (const [key, value] of Object.entries(ratios))
        expect(value, key).toBeGreaterThanOrEqual(['focus', 'input'].includes(key) ? 3 : 4.5);
      await audit(page);
      await menu(page);
      if (!high && theme === 'Claro') await capture(page, 'menu-acessibilidade', false);
      await audit(page);
    });
  }
for (const width of [390, 768, 1440]) {
  test('reflow em ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    await reflow(page);
    if (width === 390) {
      await capture(page, 'mobile-claro');
      await page.getByText('Escuro', { exact: true }).first().click();
      await capture(page, 'mobile-escuro');
      await page.getByText('Claro', { exact: true }).first().click();
    }
    const dialog = await menu(page);
    for (let i = 0; i < 4; i++) await dialog.getByLabel('Aumentar texto').click();
    await expect(page.locator('html')).toHaveCSS('font-size', '32px');
    expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await reflow(page);
    if (width === 390) {
      await capture(page, 'mobile-ampliado');
      await audit(page);
    }
  });
}
