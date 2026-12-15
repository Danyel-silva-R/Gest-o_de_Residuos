import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { CitizenLayout } from '@/app/layouts/CitizenLayout';
import { MunicipalLayout } from '@/app/layouts/MunicipalLayout';
import { PageHeader } from '@/app/layouts/PageFrame';
import { PlatformLayout } from '@/app/layouts/PlatformLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { Home } from '@/areas/public/pages';
import { AccessibilityProvider } from '@/shared/accessibility/AccessibilityProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';

function mount(layout: ReactNode) {
  render(
    <MemoryRouter>
      <ThemeProvider preview="light">
        <AccessibilityProvider preview={{ scale: 100, contrast: false, motion: false }}>
          {layout}
        </AccessibilityProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Acessibilidade' })).toBeVisible();
  expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();
}

it('oferece navegação pública e identifica serviços ainda indisponíveis', async () => {
  mount(
    <PublicLayout>
      <Home />
    </PublicLayout>,
  );
  expect(screen.getByRole('contentinfo')).toHaveTextContent('Gestão de Resíduos');
  expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
  await userEvent.click(screen.getByRole('link', { name: 'Serviços' }));
  expect(screen.getByText('Serviços ainda indisponíveis')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Serviços' })).toHaveAttribute('aria-current', 'page');
});
it('exibe identidade configurável e delega a escolha de seção ao consumidor', async () => {
  const navigate = vi.fn();
  mount(
    <CitizenLayout
      institution={{ municipality: 'Município de teste' }}
      onNavigate={navigate}
      active="cronograma"
    >
      <PageHeader title="Calendário" />
    </CitizenLayout>,
  );
  expect(screen.getByText('Município de teste')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Cronograma' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Minhas solicitações' }));
  expect(navigate).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'solicitacoes', available: false }),
  );
});
it('preserva nomes e seção ativa ao recolher e expandir a barra municipal', async () => {
  const user = userEvent.setup();
  mount(
    <MunicipalLayout active="agenda" onNavigate={vi.fn()}>
      <h1>Agenda</h1>
    </MunicipalLayout>,
  );
  const nav = within(screen.getByRole('navigation', { name: 'Navegação municipal' }));
  expect(nav.getAllByRole('button')).toHaveLength(15);
  await user.click(screen.getByRole('button', { name: 'Recolher barra lateral' }));
  expect(nav.getByRole('button', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('navigation', { name: 'Caminho de navegação' })).toHaveTextContent(
    'OperaçõesAgenda',
  );
  await user.click(screen.getByRole('button', { name: 'Expandir barra lateral' }));
  expect(screen.getByRole('button', { name: 'Recolher barra lateral' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});
it('separa a navegação global dos módulos municipais', () => {
  mount(
    <PlatformLayout>
      <h1>Visão geral</h1>
    </PlatformLayout>,
  );
  const nav = within(screen.getByRole('navigation', { name: 'Navegação global' }));
  expect(nav.getAllByRole('button')).toHaveLength(6);
  expect(nav.getByText('Organizações')).toBeVisible();
  expect(nav.queryByText('Contêineres')).not.toBeInTheDocument();
  expect(screen.queryByText('Município não definido')).not.toBeInTheDocument();
});
