import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:5193';
const diagnostic = origin + '/dev/api';
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    fullPage: true,
    animations: 'disabled',
    path: '../../docs/frontend/evidence/step-06/msw-' + name + '.png',
  });
}
test('inicia MSW antes do diagnóstico e mantém as restrições', async ({ page }) => {
  await page.goto(diagnostic);
  await expect(page.getByText('Modo simulado')).toBeVisible();
  await expect(page.getByText(/420 s/)).toBeVisible();
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(
    origin + '/mockServiceWorker.js',
  );
  await capture(page, 'sucesso');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await capture(page, 'escuro');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await capture(page, 'mobile');
  await page.goto(origin + '/');
  await expect(page.getByText(/API simulada com MSW/)).toBeVisible();
  await capture(page, 'modo');
  for (const path of ['/cidadao', '/secretaria/exemplo', '/plataforma']) {
    await page.goto(origin + path);
    await expect(page.getByRole('main')).toContainText('Acesso bloqueado');
  }
});
test('carregamento, cancelamento, nova tentativa e atualização', async ({ page }) => {
  await page.goto(diagnostic + '?scenario=slow');
  await expect(page.getByText('Consultando o processo…')).toBeVisible();
  await capture(page, 'carregamento');
  await page.getByText('Cancelar consulta').click();
  await expect(page.getByText('Consulta cancelada')).toBeVisible();
  await page.getByText('Consultar novamente').click();
  await expect(page.getByText('Resposta válida')).toBeVisible({ timeout: 8000 });
  await page.getByText('Consultar novamente').click();
  await expect(page.getByText('Atualizando resposta…')).toBeVisible();
  await page.getByText('Cancelar consulta').click();
  await expect(page.getByText('Última resposta válida')).toBeVisible();
});
test('falhas reproduzíveis sem servidor externo', async ({ page }) => {
  for (const [name, message] of Object.entries({
    network: 'Não foi possível conectar',
    http: 'Erro HTTP 503',
    invalid: 'formato esperado',
    timeout: 'não respondeu a tempo',
  })) {
    await page.goto(diagnostic + '?scenario=' + name);
    await expect(page.getByRole('alert')).toContainText(message, { timeout: 16000 });
    await expect(page.getByText('Tentar novamente')).toBeVisible();
    if (name !== 'timeout') await capture(page, name);
  }
});
test('desativa apenas o worker conhecido e mantém o modo real sem consultar a API', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/mockServiceWorker.js');
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole('main')).toBeVisible();
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
  ).toBe(0);
  await expect(page.getByText(/API simulada/)).toHaveCount(0);
});
test('exclui simulação e diagnóstico do artefato e do preview', async ({ page }) => {
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    expect(file).not.toMatch(/mockServiceWorker|mocks|ApiDiagnostic/i);
    if (file.endsWith('.js'))
      expect(readFileSync(join('dist', file), 'utf8')).not.toMatch(
        /mockServiceWorker|setupWorker|MOCK_ACTIVATE|API simulada com MSW|Diagnóstico da API|\/dev\/api/,
      );
  }
  await page.goto('http://127.0.0.1:5192/dev/api?scenario=slow');
  await expect(page.getByRole('main')).toContainText('Página não encontrada');
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
  ).toBe(0);
});
