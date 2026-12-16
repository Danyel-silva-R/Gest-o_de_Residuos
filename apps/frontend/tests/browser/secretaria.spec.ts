import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
import { documentPage } from './evidence';
const catalog = 'http://127.0.0.1:6006/iframe.html?playwright=1&viewMode=story&id=secretaria--';
async function story(page: Page, name: string, theme = 'light', scale = 100) {
  await page.goto(
    catalog + name + '&globals=appearance:' + theme + ';scale:' + scale + ';motion:reduce',
  );
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20000 });
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-scale', String(scale));
  await expect(html).toHaveAttribute('data-theme', theme.split('-')[0] ?? 'light');
  await expect(html).toHaveAttribute('data-contrast', theme.endsWith('high') ? 'high' : 'normal');
  await page.evaluate(() => document.fonts.ready);
}
async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 1024 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    'largura ' + width,
  ).toBeLessThanOrEqual(0);
}
async function capture(page: Page, name: string) {
  await page.mouse.move(0, 0);
  await documentPage(page, '../../docs/frontend/evidence/step-09-1/demo-' + name + '.png');
}
async function audit(page: Page, scope = '#storybook-root') {
  const r = await new AxeBuilder({ page }).include(scope).analyze();
  console.log(
    'secretaria-axe',
    r.passes.length,
    r.incomplete.map((v) => v.id),
  );
  expect(r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}
for (const name of [
  'visao-geral',
  'solicitacoes',
  'detalhes',
  'fila',
  'atendimentos',
  'prorrogacoes',
  'retiradas',
  'cancelamentos',
  'historico',
]) {
  test('Secretaria adaptável · ' + name, async ({ page }) => {
    test.setTimeout(100000);
    for (const scale of [100, 200]) {
      await story(page, name, 'light', scale);
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await resize(page, width);
        if (scale === 100 && (width === 390 || width === 1440))
          await capture(page, name + '-' + width);
        if (scale === 200 && width === 390 && name === 'solicitacoes')
          await capture(page, 'texto-200');
      }
      await resize(page, scale === 200 ? 320 : 1440);
      await audit(page);
    }
  });
}
test('visão geral até confirmação por teclado sem envio ou persistência', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() !== 'GET' ||
      request.url().includes(':3001') ||
      request.url().includes('AmostraLocal')
    )
      sent.push(request.url());
  });
  await story(page, 'fluxo-de-analise');
  const url = page.url();
  await page.getByRole('button', { name: 'Consultar solicitações' }).click();
  await page.getByRole('searchbox').fill('2048');
  await page.getByLabel('Bairro').selectOption('Jardim Azul');
  await expect(page.getByText('Resultados · 1')).toBeVisible();
  await capture(page, 'filtros');
  await page.getByRole('button', { name: 'SM-2048' }).click();
  const trigger = page.getByRole('button', { name: 'Aprovar solicitação' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Fechar')).toBeFocused();
  await capture(page, 'aprovacao');
  await audit(page, '[role=dialog]');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole('textbox').fill('AmostraLocal');
  await dialog.getByText('Confirmar demonstração').click();
  await expect(dialog.getByText('Demonstração concluída')).toBeVisible();
  expect(page.url()).toBe(url);
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]).includes('AmostraLocal'),
    ),
  ).toBe(false);
  expect(sent).toEqual([]);
});
test('fila recebida e revisão de prioridade', async ({ page }) => {
  await story(page, 'fluxo-da-fila');
  await page.getByRole('button', { name: 'Consultar fila' }).click();
  await expect(page.getByRole('main').locator('tbody tr').first()).toContainText('SM-2014');
  await expect(page.getByText('Não informada')).toBeVisible();
  await expect(page.getByRole('main').locator('thead button')).toHaveCount(0);
  await page.getByRole('button', { name: 'SM-2014' }).click();
  await page.getByText('Analisar prioridade').click();
  await capture(page, 'prioridade');
  await audit(page, '[role=dialog]');
});
test('rejeição, falha, conflito e interrupção', async ({ page }) => {
  for (const name of ['rejeicao', 'processamento', 'falha', 'conflito']) {
    await story(page, name);
    await page
      .getByText(name === 'rejeicao' ? 'Rejeitar solicitação' : 'Aprovar solicitação')
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Confirmar demonstração').click();
    if (name === 'rejeicao') await expect(dialog.getByRole('textbox')).toBeFocused();
    if (name === 'processamento')
      await expect(dialog.getByText('Confirmar demonstração')).toBeDisabled();
    if (name === 'falha') await expect(dialog.getByText('Tentar novamente')).toBeVisible();
    if (name === 'conflito')
      await expect(dialog.getByText('Conflito de atualização')).toBeVisible();
    await capture(page, name);
    await resize(page, 320);
    await audit(page, '[role=dialog]');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await resize(page, 1440);
  }
});
test('temas, fila vazia e navegação móvel', async ({ page }) => {
  for (const theme of ['dark', 'light-high', 'dark-high']) {
    await story(page, 'visao-geral', theme);
    await capture(page, theme);
    await audit(page);
  }
  await story(page, 'fila-vazia');
  await expect(page.getByText('Fila vazia')).toBeVisible();
  await capture(page, 'fila-vazia');
  await resize(page, 390);
  await page.getByLabel('Abrir navegação').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Solicitações', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Solicitações' })).toBeVisible();
});
test('rotas privadas isoladas e produção sem exemplos da Secretaria', async ({ page }) => {
  for (const port of [5191, 5192]) {
    for (const path of [
      'cidadao',
      'plataforma',
      'secretaria/exemplo',
      'secretaria/exemplo/fila',
      'secretaria/exemplo/solicitacoes',
      'secretaria/exemplo/solicitacoes/analise',
    ]) {
      await page.goto('http://127.0.0.1:' + port + '/' + path + '?demo=true');
      await expect(page.getByRole('main')).toContainText(
        path.split('/').length > 2 ? 'Página não encontrada' : 'Acesso bloqueado',
      );
    }
  }
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    expect(file).not.toMatch(/secretaria|fixtures/i);
    if (file.endsWith('.js'))
      expect(readFileSync(join('dist', file), 'utf8')).not.toMatch(
        /SM-2048|Vale das Sementes|CX-DEMO-A|Demonstração da Secretaria|Analisar prioridade|Aprovar prorrogação/,
      );
  }
});
