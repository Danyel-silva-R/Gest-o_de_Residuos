import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
import { documentPage } from './evidence';
const catalog = 'http://127.0.0.1:6006/iframe.html?playwright=1&viewMode=story&id=secretaria-';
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
  await documentPage(page, '../../docs/frontend/evidence/step-10-1/demo-' + name + '.png');
}
async function audit(page: Page, scope = '#storybook-root') {
  const r = await new AxeBuilder({ page }).include(scope).analyze();
  console.log(
    'equipment-axe',
    r.passes.length,
    r.incomplete.map((v) => v.id),
  );
  expect(r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

const inventory = 'contêineres--inventario';
for (const name of [
  inventory,
  'contêineres--registro',
  'contêineres--detalhes',
  'contêineres--edicao',
  'contêineres--historico',
  'contêineres--indisponivel',
  'contêineres--restricoes',
  'contêineres--vazio',
  'manutenções--lista',
  'manutenções--registro',
  'manutenções--detalhes',
  'ocorrências--lista',
  'ocorrências--registro',
  'ocorrências--detalhes',
]) {
  test('gestão municipal · ' + name, async ({ page }) => {
    test.setTimeout(100000);
    for (const scale of [100, 200]) {
      await story(page, name, 'light', scale);
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await resize(page, width);
        if (
          scale === 100 &&
          (width === 1440 ||
            (width === 390 &&
              [
                inventory,
                'contêineres--registro',
                'contêineres--detalhes',
                'manutenções--lista',
                'ocorrências--lista',
              ].includes(name)))
        )
          await capture(
            page,
            name
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace('--', '-') +
              '-' +
              width,
          );
        if (scale === 200 && name === inventory && width === 390) await capture(page, 'texto-200');
      }
      await resize(page, scale === 200 ? 320 : 1440);
      await audit(page);
    }
  });
}
test('filtros e edição por teclado, manutenção e ocorrência sem envio', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (
      r.method() !== 'GET' ||
      r.url().includes('AmostraLocal') ||
      r.url().includes(':3001') ||
      r.url().includes('/api/v1/')
    )
      sent.push(r.url());
  });
  await story(page, inventory);
  await resize(page, 1440);
  const url = page.url();
  await page.getByRole('searchbox').fill('Cedro');
  await page.getByLabel('Último local', { exact: true }).selectOption('Pátio Norte');
  await expect(page.getByText(/Resultados · 1/)).toBeVisible();
  await capture(page, 'filtros');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('CX-Cedro').press('Enter');
  await button('Editar informações').click();
  await page.getByLabel('Observações').fill('AmostraLocal');
  const trigger = button('Revisar dados');
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Fechar')).toBeFocused();
  await audit(page, '[role=dialog]');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  async function finish() {
    await trigger.click();
    await button('Confirmar demonstração').click();
    await expect(dialog.getByText('Demonstração concluída')).toBeVisible();
    await button('Concluir').click();
    await expect(trigger).toBeFocused();
  }
  await finish();
  await button('Desistir').click();
  await button('Registrar manutenção').click();
  await expect(page.getByRole('combobox')).toHaveValue('CX-Cedro');
  await page.getByLabel(/^Descrição/).fill('Teste');
  await page.getByLabel(/^Data informada/).fill('2026-05-10');
  await finish();
  await resize(page, 390);
  await page.getByLabel('Abrir navegação').click();
  await button('Ocorrências').click();
  await button('Registrar ocorrência').click();
  await page.getByLabel(/^Descrição/).fill('AmostraLocal');
  await page.getByLabel(/^Data informada/).fill('2026-05-10');
  await finish();
  expect(page.url()).toBe(url);
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]).includes('AmostraLocal'),
    ),
  ).toBe(false);
  expect(sent).toEqual([]);
});
test('confirmações de manutenção, interrupção e conflitos', async ({ page }) => {
  for (const name of ['processamento', 'falha', 'conflito']) {
    await story(page, 'manutenções--' + name);
    await resize(page, 1440);
    await page.getByText('Concluir manutenção').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Confirmar demonstração').click();
    await expect(
      dialog.getByText(
        name === 'processamento'
          ? 'Interromper'
          : name === 'falha'
            ? 'Tentar novamente'
            : 'Conflito de atualização',
      ),
    ).toBeVisible();
    await capture(page, name);
    await resize(page, 320);
    await audit(page, '[role=dialog]');
    await page.keyboard.press('Escape');
    await expect(page.getByText('Concluir manutenção')).toBeFocused();
  }
});
test('temas e consulta a restrições e eventos', async ({ page }) => {
  for (const theme of ['dark', 'light-high', 'dark-high']) {
    await story(page, inventory, theme);
    await resize(page, 1440);
    await capture(page, theme);
    await audit(page);
  }
  await page.getByText('CX-Rio').click();
  await expect(page.getByText('Aguardando vistoria')).toBeVisible();
  await page.getByText('Consultar histórico').click();
  await expect(page.getByText('Restrição de utilização')).toBeVisible();
});
test('desenvolvimento e preview mantêm gestão privada isolada', async ({ page }) => {
  for (const port of [5191, 5192])
    for (const path of [
      'conteineres',
      'conteineres/cedro/editar',
      'manutencoes/novo',
      'ocorrencias/o1',
    ]) {
      await page.goto('http://127.0.0.1:' + port + '/secretaria/municipio-exemplo/' + path);
      await expect(page.getByRole('main')).toContainText('Página não encontrada');
    }
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' }))
    if (file.endsWith('.js'))
      expect(readFileSync(join('dist', file), 'utf8')).not.toMatch(
        /CX-Cedro|MN-410|OC-620|Retirar de circulação/,
      );
});
