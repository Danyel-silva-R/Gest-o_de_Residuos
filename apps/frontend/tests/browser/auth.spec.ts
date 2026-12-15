import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const routes = ['login', 'cadastro', 'recuperar-senha', 'redefinir-senha'];
const widths = [320, 390, 768, 1024, 1440, 1920];
const evidence = '../../docs/frontend/evidence/step-07-1/';
async function capture(page: Page, file: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ fullPage: true, animations: 'disabled', path: evidence + file + '.png' });
}
async function audit(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  console.log(
    'auth-axe',
    result.passes.length,
    result.incomplete.map((rule) => rule.id),
  );
  expect(result.violations.map((rule) => [rule.id, rule.nodes.map((n) => n.target)])).toEqual([]);
}
async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: width === 1024 ? 420 : width < 768 ? 844 : 1000 });
  const fit = await page.evaluate(
    () =>
      document.documentElement.scrollWidth <= innerWidth &&
      Array.from(document.querySelectorAll('form, input, form button')).every(
        (el) => el.getBoundingClientRect().right <= innerWidth + 1,
      ),
  );
  expect(fit, 'reflow ' + width).toBe(true);
}
for (const path of routes) {
  test('interface pública e reflow de ' + path, async ({ page }) => {
    test.setTimeout(120000);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (['fetch', 'xhr'].includes(request.resourceType()) && request.url().includes(':3001'))
        requests.push(request.url());
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [theme, contrast, scale] of [
      ['light', false, 100],
      ['dark', false, 100],
      ['light', true, 100],
      ['dark', true, 100],
      ['light', false, 200],
    ] as const) {
      if (page.url() === 'about:blank') await page.goto('/');
      await page.evaluate(
        ({ theme, contrast, scale }) => {
          localStorage.setItem('gr.theme', JSON.stringify(theme));
          localStorage.setItem('gr.access', JSON.stringify({ scale, contrast, motion: true }));
        },
        { theme, contrast, scale },
      );
      await page.goto('/' + path);
      const form = page.getByRole('form');
      await expect(form).toBeVisible();
      const html = page.locator('html');
      await expect(html).toHaveAttribute('data-theme', theme);
      await expect(html).toHaveAttribute('data-contrast', contrast ? 'high' : 'normal');
      await expect(html).toHaveAttribute('data-scale', String(scale));
      await expect(form.locator('input:enabled,button:enabled')).toHaveCount(0);
      await expect(form.getByText('Serviço indisponível')).toBeVisible();
      for (const width of widths) {
        await resize(page, width);
        if (theme === 'light' && !contrast && scale === 100 && (width === 390 || width === 1440))
          await capture(page, path + (width === 390 ? '-mobile' : '-desktop'));
        if (width === 1024) await form.locator('button[type=submit]').scrollIntoViewIfNeeded();
      }
      await resize(page, scale === 200 ? 320 : 1440);
      if (path === 'login' && theme === 'dark')
        await capture(page, contrast ? 'contraste-escuro' : 'escuro');
      if (path === 'cadastro' && contrast && theme === 'light')
        await capture(page, 'contraste-claro');
      if (path === 'redefinir-senha' && scale === 200) await capture(page, 'texto-200');
      await audit(page);
    }
    expect(requests).toEqual([]);
  });
}
test('preview mantém envio indisponível e áreas fechadas', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || ['xhr', 'fetch'].includes(request.resourceType()))
      sent.push(request.url());
  });
  const preview = 'http://127.0.0.1:5192/';
  for (const path of routes) {
    await page.goto(preview + path);
    await expect(page.getByRole('form')).toBeVisible();
    expect(
      await page
        .locator('form')
        .evaluate((form) =>
          form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })),
        ),
    ).toBe(false);
    await expect(page).toHaveURL(preview + path);
    await expect(page.locator('form input:enabled, form button:enabled')).toHaveCount(0);
  }
  for (const path of ['cidadao', 'secretaria/exemplo', 'plataforma']) {
    await page.goto(preview + path + '?demo=true');
    await expect(page.getByRole('main')).toContainText('Acesso bloqueado');
  }
  expect(sent).toEqual([]);
});
const catalog = 'http://127.0.0.1:6006/iframe.html?playwright=1&viewMode=story&id=auth--';
test('validação, foco, visibilidade e privacidade no catálogo', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() !== 'GET' ||
      request.url().includes(':3001') ||
      request.url().includes('synthetic-only')
    )
      sent.push(request.url());
  });
  await page.goto(catalog + 'cadastro');
  await expect(page.getByRole('form')).toBeVisible({ timeout: 20000 });
  const before = page.url();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('alert')).toBeFocused();
  await capture(page, 'validacao');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel(/^Nome completo/)).toBeFocused();
  await page.getByLabel(/^Nome completo/).fill('Exemplo');
  await page.getByLabel(/^E-mail/).fill('synthetic-only@example.invalid');
  const password = page.getByLabel(/^Senha/);
  await password.fill('synthetic-only');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByLabel(/^Confirmar senha/).fill('synthetic-only');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByText('Validação local concluída')).toBeVisible();
  expect(page.url()).toBe(before);
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]).includes('synthetic-only'),
    ),
  ).toBe(false);
  expect(sent).toEqual([]);
});
test('estados demonstrativos identificados', async ({ page }) => {
  for (const [id, title] of Object.entries({
    indisponivel: 'Serviço indisponível',
    recebida: 'Solicitação recebida',
    concluida: 'Senha redefinida',
    processamento: 'Processando…',
    conexao: 'Falha de conexão',
    'link-expirado': 'Link expirado',
    'link-invalido': 'Link inválido',
    falha: 'Erro inesperado',
  })) {
    await page.goto(catalog + id);
    await expect(page.getByText(/Demonstração · Use apenas/)).toBeVisible();
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    await capture(page, 'story-' + id);
  }
});
