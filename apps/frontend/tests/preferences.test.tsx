import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';

const root = document.documentElement.dataset;
function start() {
  const router = createMemoryRouter(routes);
  return render(<AppProviders router={router} />);
}
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('acompanha o dispositivo e remove listeners ao desmontar', async () => {
  const media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('matchMedia', (query: string) =>
    query.includes('color-scheme')
      ? media
      : { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() },
  );
  const view = start();
  expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked();
  expect(root.theme).toBe('dark');
  function change(matches: boolean) {
    act(() => {
      media.matches = matches;
      media.addEventListener.mock.calls[0]?.[1]();
    });
  }
  change(false);
  expect(root.theme).toBe('light');
  await userEvent.click(screen.getByRole('radio', { name: 'Claro' }));
  change(true);
  expect(root.theme).toBe('light');
  view.unmount();
  expect(media.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
});

it.each([
  ['Claro', 'light'],
  ['Escuro', 'dark'],
])('persiste e restaura o tema %s', async (label, value) => {
  const view = start();
  await userEvent.click(screen.getByRole('radio', { name: label }));
  expect(root.theme).toBe(value);
  expect(JSON.parse(localStorage.getItem('gr.theme') ?? 'null')).toBe(value);
  view.unmount();
  start();
  expect(screen.getByRole('radio', { name: label })).toBeChecked();
});

it('descarta valores inválidos e JSON malformado', () => {
  localStorage.setItem('gr.theme', '{');
  localStorage.setItem('gr.access', JSON.stringify({ scale: 300, contrast: 'true', motion: 1 }));
  start();
  expect(root).toMatchObject({
    scale: '100',
    motion: 'normal',
    contrast: 'normal',
    theme: 'light',
  });
  expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked();
});

it('funciona sem acesso ao armazenamento', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw Error();
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw Error();
  });
  start();
  await userEvent.click(screen.getByRole('radio', { name: 'Escuro' }));
  expect(root.theme).toBe('dark');
});

it('permite selecionar o tema com as setas', async () => {
  const user = userEvent.setup();
  start();
  screen.getByRole('radio', { name: 'Sistema' }).focus();
  await user.keyboard('{ArrowLeft}');
  expect(screen.getByRole('radio', { name: 'Escuro' })).toBeChecked();
});

it('restaura escala, contraste e movimento independentes', () => {
  localStorage.setItem('gr.access', JSON.stringify({ scale: 112.5, contrast: true, motion: true }));
  start();
  expect(root).toMatchObject({ scale: '112.5', contrast: 'high', motion: 'reduce' });
});

it('atualiza a escala, salva opções e permite restaurar o padrão', async () => {
  const user = userEvent.setup();
  start();
  const dialog = document.querySelector('dialog');
  if (!dialog) throw Error('Diálogo ausente');
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
  await user.click(screen.getByRole('button', { name: 'Acessibilidade' }));
  await user.click(screen.getByLabelText('Aumentar texto'));
  expect(screen.getByLabelText('Escala de texto')).toHaveTextContent('112,5%');
  await user.click(screen.getByLabelText('Alto contraste'));
  await user.click(screen.getByLabelText('Reduzir animações'));
  expect(JSON.parse(localStorage.getItem('gr.access') ?? 'null')).toEqual({
    scale: 112.5,
    contrast: true,
    motion: true,
  });
  await user.click(screen.getByLabelText('Diminuir texto'));
  expect(screen.getByLabelText('Diminuir texto')).toBeDisabled();
  await user.click(screen.getByText('Texto padrão'));
  await user.click(screen.getByText(/Restaurar todas/));
  expect(root).toMatchObject({ scale: '100', contrast: 'normal', motion: 'normal' });
  await user.click(screen.getByLabelText('Fechar'));
  expect(dialog.open).toBe(false);
});
