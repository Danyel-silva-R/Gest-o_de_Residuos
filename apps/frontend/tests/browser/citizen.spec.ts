import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
const catalog = 'http://127.0.0.1:6006/iframe.html?playwright=1&viewMode=story&id=citizen--';
const widths = [320, 390, 768, 1024, 1440, 1920];
async function story(page: Page, name: string, theme = 'light', scale = 100) {
  await page.goto(
    catalog + name + '&globals=appearance:' + theme + ';scale:' + scale + ';motion:reduce',
  );
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20000 });
  await expect(page.locator('html')).toHaveAttribute('data-scale', String(scale));
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme.split('-')[0] ?? 'light');
  await expect(page.locator('html')).toHaveAttribute(
    'data-contrast',
    theme.endsWith('high') ? 'high' : 'normal',
  );
  await page.evaluate(() => document.fonts.ready);
}
async function snap(page: Page, name: string) {
  await page.screenshot({
    fullPage: true,
    animations: 'disabled',
    path: '../../docs/frontend/evidence/step-08-1/demo-' + name + '.png',
  });
}
async function fit(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 1024 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, 'largura ' + width).toBeLessThanOrEqual(0);
}
async function audit(page: Page, scope = '#storybook-root') {
  const r = await new AxeBuilder({ page }).include(scope).analyze();
  console.log(
    'citizen-axe',
    r.passes.length,
    r.incomplete.map((v) => v.id),
  );
  expect(r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}
for (const name of [
  'inicio',
  'nova',
  'solicitacoes',
  'detalhes',
  'historico',
  'disponibilidade',
  'cronograma',
  'perfil',
]) {
  test('reflow e acessibilidade de ' + name, async ({ page }) => {
    test.setTimeout(100000);
    for (const scale of [100, 200]) {
      await story(page, name, 'light', scale);
      for (const width of widths) {
        await fit(page, width);
        if (scale === 100 && (width === 1440 || width === 390))
          await snap(page, name + '-' + width);
        if (scale === 200 && width === 390 && name === 'inicio') await snap(page, 'texto-200');
      }
      await fit(page, scale === 200 ? 320 : 1440);
      await audit(page);
    }
  });
}
test('fluxo em memória sem envio ou armazenamento', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() !== 'GET' ||
      request.url().includes(':3001') ||
      request.url().includes('AmostraLocal')
    )
      sent.push(request.url());
  });
  await story(page, 'fluxo-completo');
  const url = page.url();
  await page.getByRole('button', { name: 'Solicitar contêiner' }).click();
  await page.getByText('Continuar').click();
  await expect(page.getByLabel(/^Bairro/)).toBeFocused();
  await page.getByLabel(/^Bairro/).selectOption({ label: 'Jardim do Sol' });
  await page.getByLabel(/^Logradouro/).fill('Rua AmostraLocal');
  await page.getByLabel('Número').fill('S/N');
  await snap(page, 'local');
  await page.getByText('Continuar').click();
  await expect(page.getByRole('heading', { name: 'Informações da solicitação' })).toBeFocused();
  await page.getByLabel(/^Descrição/).fill('Exemplo de limpeza de quintal');
  await snap(page, 'informacoes');
  await page.getByText('Revisar solicitação').click();
  await expect(page.getByText('Rua AmostraLocal')).toBeVisible();
  await snap(page, 'revisao');
  await page.getByText('Confirmar demonstração').click();
  await expect(page.getByText('Confirmação demonstrativa')).toBeVisible();
  await snap(page, 'confirmacao');
  await page.getByText('Ver detalhes da demonstração').click();
  await expect(page.getByText(/Rua AmostraLocal/)).toBeVisible();
  expect(page.url()).toBe(url);
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]).includes('AmostraLocal'),
    ),
  ).toBe(false);
  expect(sent).toEqual([]);
});
test('diálogos e retorno de foco', async ({ page }) => {
  await story(page, 'detalhes');
  for (const [name, id] of [
    ['Solicitar prorrogação', 'prorrogacao'],
    ['Solicitar retirada antecipada', 'retirada'],
    ['Solicitar cancelamento', 'cancelamento'],
  ] as const) {
    const trigger = page.getByRole('button', { name });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const role = id === 'cancelamento' ? 'alertdialog' : 'dialog';
    await expect(page.getByRole(role)).toBeVisible();
    await snap(page, id);
    await audit(page, '[role=' + role + ']');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
  await page.getByText('Solicitar cancelamento').click();
  await page.getByText('Simular cancelamento').click();
  await expect(page.getByText('Demonstração concluída')).toBeVisible();
});
test('temas e estados sem resultados', async ({ page }) => {
  for (const theme of ['dark', 'light-high', 'dark-high']) {
    await story(page, 'inicio', theme);
    await snap(page, theme);
    await audit(page);
  }
  for (const name of ['sem-pedidos', 'sem-limpeza']) {
    await story(page, name);
    await snap(page, name);
  }
});
test('aplicação e preview não expõem demonstrações', async ({ page }) => {
  for (const host of ['http://127.0.0.1:5191', 'http://127.0.0.1:5192']) {
    for (const path of [
      'cidadao',
      'secretaria/exemplo',
      'plataforma',
      'cidadao/solicitacoes/nova',
      'cidadao/solicitacoes',
      'cidadao/solicitacoes/ativo',
      'cidadao/historico',
      'cidadao/cronograma',
      'cidadao/disponibilidade',
      'cidadao/perfil',
    ]) {
      await page.goto(host + '/' + path + '?demo=true');
      await expect(page.getByRole('main')).toContainText(
        path.startsWith('cidadao/') ? 'Página não encontrada' : 'Acesso bloqueado',
      );
    }
  }
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    expect(file).not.toMatch(/citizen|fixtures/i);
    if (file.endsWith('.js'))
      expect(readFileSync(join('dist', file), 'utf8')).not.toMatch(
        /DEMO-008|Rua de Exemplo|Vila das Folhas|Confirmação demonstrativa|Simular cancelamento|Pomar Verde/,
      );
  }
});
