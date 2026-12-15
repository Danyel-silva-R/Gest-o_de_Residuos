import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';

import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import { apiOrigin } from '@/shared/config/environment';

function start(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<AppProviders router={router} />);
  return router;
}

it('estrutura a página pública e oferece um atalho antes da navegação', async () => {
  const user = userEvent.setup();
  start();
  expect(screen.getByRole('banner')).toHaveTextContent('Gestão de Resíduos');
  expect(screen.getByRole('main')).toContainElement(
    screen.getByRole('heading', { level: 1, name: 'Portal público' }),
  );
  expect(screen.getByRole('navigation')).toHaveAccessibleName('Acesso ao portal');
  await user.tab();
  const skip = screen.getByRole('link', { name: /Pular/ });
  expect(skip).toHaveFocus();
  expect(skip).toHaveAttribute('href', '#conteudo');
  expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo');
});

it('passa pelas verificações estruturais do axe no portal', async () => {
  start();
  expect(screen.getByRole('heading', { name: 'Portal público' })).toBeVisible();
  const result = await axe.run(document.body, {
    runOnly: {
      type: 'rule',
      values: [
        'link-name',
        'region',
        'heading-order',
        'page-has-heading-one',
        'landmark-one-main',
        'aria-valid-attr',
      ],
    },
  });
  expect(result.violations).toEqual([]);
});

it.each([
  ['Entrar', '/login'],
  ['Criar conta', '/cadastro'],
])('navega para %s e volta', async (label, path) => {
  const user = userEvent.setup();
  const router = start();
  await user.click(screen.getByRole('link', { name: label }));
  expect(router.state.location.pathname).toBe(path);
  expect(screen.getByRole('heading', { name: label })).toBeVisible();
  expect(screen.getByRole('main')).toHaveFocus();
  await user.click(screen.getByRole('link', { name: 'Voltar ao início' }));
  expect(router.state.location.pathname).toBe('/');
});

it.each(['/inexistente', '/secretaria', '/cidadao/extra'])(
  'trata %s como página ausente',
  (path) => {
    start(path);
    expect(screen.getByRole('heading')).toHaveTextContent('Página não encontrada');
  },
);

it.each([
  ['/cidadao', 'Portal do cidadão'],
  ['/secretaria/tucurui', 'Secretaria Municipal'],
  ['/secretaria/breu-branco', 'Secretaria Municipal'],
  ['/plataforma', 'Administração global'],
])('mostra só o aviso do layout restrito em %s', async (path, title) => {
  start(path + '?demo=true');
  expect(await screen.findByRole('heading', { name: title })).toBeVisible();
  expect(screen.getByRole('main')).toHaveTextContent('Acesso bloqueado');
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
    '#conteudo',
    '/',
    '/',
  ]);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('aceita apenas origens públicas HTTP e HTTPS sem credenciais, caminho ou consulta', () => {
  expect(apiOrigin()).toBe('http://localhost:3001');
  expect(apiOrigin('https://example.org/')).toBe('https://example.org');
  for (const value of [
    '',
    'x',
    'ftp://example.org',
    'https://user@example.org',
    'https://example.org/api/v1',
    'https://example.org?q=1',
  ])
    expect(() => apiOrigin(value)).toThrow();
});

it('trata erro de inicialização sem expor detalhes', () => {
  vi.stubEnv('VITE_API_BASE_URL', 'configuração inválida');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  start();
  expect(screen.getByRole('heading')).toHaveTextContent('Não foi possível carregar');
  expect(document.body).not.toHaveTextContent('configuração inválida');
});

it('trata falhas de rota com uma saída para o início', async () => {
  const router = createMemoryRouter([
    {
      ...routes[0],
      index: false,
      children: [
        {
          index: true,
          loader: () => {
            throw new Error('detalhe interno');
          },
          element: <p>Conteúdo indisponível</p>,
        },
      ],
    },
  ]);
  render(<AppProviders router={router} />);
  expect(await screen.findByRole('heading')).toHaveTextContent('Não foi possível carregar');
  expect(screen.getByRole('link')).toHaveAttribute('href', '/');
  expect(document.body).not.toHaveTextContent('detalhe interno');
});
