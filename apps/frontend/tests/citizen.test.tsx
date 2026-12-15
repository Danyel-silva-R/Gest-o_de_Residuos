import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps } from 'react';
import { expect, it, vi } from 'vitest';
import { AccessibilityProvider } from '@/shared/accessibility/AccessibilityProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import {
  Details,
  RequestActions,
  RequestStatusBadge,
  RequestTimeline,
  situations,
} from '@/areas/citizen/Requests';
import { AvailabilityCard, CleaningScheduleCard } from '@/areas/citizen/Services';
import { Portal } from '../stories/citizen/Portal';
import { active, schedule } from '../stories/citizen/fixtures';

function mount(props: ComponentProps<typeof Portal> = {}) {
  render(
    <ThemeProvider preview="light">
      <AccessibilityProvider preview={{ scale: 100, contrast: false, motion: true }}>
        <Portal {...props} />
      </AccessibilityProvider>
    </ThemeProvider>,
  );
  return userEvent.setup();
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const main = () => within(screen.getByRole('main'));
it('percorre o portal e muda a seção atual com acesso ao perfil', async () => {
  const user = mount();
  expect(screen.getByText('DEMO-008')).toBeVisible();
  await user.click(main().getByText('Minhas solicitações'));
  expect(screen.getByRole('main')).toHaveFocus();
  await user.click(button('Ver detalhes DEMO-007'));
  expect(screen.getByText('Aguardar disponibilidade')).toBeVisible();
  expect(screen.queryByText('Solicitar cancelamento')).toBeNull();
  await user.click(button('Perfil'));
  expect(screen.getByText('exemplo@example.invalid')).toBeVisible();
  expect(screen.queryByRole('textbox')).toBeNull();
  await user.click(button('Início'));
  await user.click(main().getByText('Disponibilidade'));
  expect(screen.getByText('Disponibilidade limitada')).toBeVisible();
});
it('valida, corrige, preserva o rascunho e confirma sem rede nem persistência', async () => {
  const request = vi.spyOn(globalThis, 'fetch');
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const user = mount();
  await user.click(button('Solicitar contêiner'));
  expect(screen.getByRole('progressbar')).toHaveValue(33);
  await user.click(button('Continuar'));
  const district = screen.getByLabelText(/^Bairro/);
  expect(district).toHaveFocus();
  expect(district).toHaveAccessibleDescription(/Preencha/);
  await user.selectOptions(district, 'Jardim do Sol');
  expect(district).not.toHaveAttribute('aria-invalid');
  await user.selectOptions(screen.getByLabelText(/^Município/), 'Serra do Ipê');
  expect(district).toHaveValue('');
  await user.selectOptions(district, 'Pomar Verde');
  await user.type(screen.getByLabelText(/^Logradouro/), 'Rua teste');
  await user.type(screen.getByLabelText('Ponto de referência'), 'Exemplo');
  await user.click(button('Continuar'));
  expect(screen.getByRole('heading', { name: 'Informações da solicitação' })).toHaveFocus();
  await user.click(button('Revisar solicitação'));
  expect(screen.getByLabelText(/^Descrição/)).toHaveFocus();
  await user.type(screen.getByLabelText(/^Descrição/), 'Limpeza');
  await user.click(button('Voltar'));
  expect(screen.getByLabelText(/^Logradouro/)).toHaveValue('Rua teste');
  await user.click(button('Continuar'));
  await user.click(button('Revisar solicitação'));
  expect(screen.getByText('Limpeza')).toBeVisible();
  await user.click(button('Voltar'));
  await user.type(screen.getByLabelText('Informações complementares'), 'Teste');
  await user.click(button('Revisar solicitação'));
  await user.click(button('Confirmar demonstração'));
  await user.click(button('Ver detalhes da demonstração'));
  expect(screen.getByText(/Rua teste, Exemplo, Pomar Verde, Serra do Ipê/)).toBeVisible();
  expect(screen.getByText('Teste')).toBeVisible();
  expect(screen.queryByText(/DEMO-/)).toBeNull();
  expect(request).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
}, 15000);
it('filtra histórico por período, protocolo e situação', async () => {
  const user = mount({ path: 'historico' });
  const query = screen.getByLabelText('Buscar por protocolo');
  await user.type(query, 'demo-003');
  expect(screen.queryByText('DEMO-002')).toBeNull();
  await user.clear(query);
  await user.selectOptions(screen.getByLabelText('Situação'), 'Rejeitada');
  expect(screen.getByText('DEMO-002')).toBeVisible();
  const from = screen.getByLabelText('De');
  fireEvent.change(from, { target: { value: '2026-11-01' } });
  expect(screen.getByText('Nenhuma solicitação encontrada')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-10-15' } });
  expect(screen.getByLabelText('Até')).toHaveAttribute('aria-invalid', 'true');
  fireEvent.change(from, { target: { value: '2026-10-01' } });
  await user.click(button('Ver detalhes DEMO-002'));
  expect(screen.getByText('Rejeitada')).toBeVisible();
});
it('muda de página e reinicia na primeira ao filtrar', async () => {
  const user = mount({ path: 'solicitacoes' });
  await user.click(button('Próxima'));
  expect(screen.getByText('DEMO-004')).toBeVisible();
  await user.click(button('Anterior'));
  await user.click(button('Próxima'));
  await user.selectOptions(screen.getByLabelText('Situação'), 'Pendente');
  expect(screen.getByText('DEMO-005')).toBeVisible();
  await user.click(button('Solicitar contêiner'));
  expect(screen.getByText('Local do atendimento')).toBeVisible();
});
it('separa a programação por município, bairro e data', async () => {
  const user = mount({ path: 'cronograma' });
  expect(screen.getByText('Programação alterada')).toBeVisible();
  expect(screen.getByText('Cancelada')).toBeVisible();
  expect(screen.queryByText('Limpeza da avenida principal.')).toBeNull();
  await user.selectOptions(screen.getByLabelText('Bairro'), 'Lago Azul');
  expect(screen.queryByText('Cancelada')).toBeNull();
  await user.selectOptions(screen.getByLabelText('Município'), 'Serra do Ipê');
  expect(screen.getByLabelText('Bairro')).toHaveValue('');
  expect(screen.getByText('Limpeza da avenida principal.')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-20' } });
  expect(screen.getByText('Nenhuma ação encontrada')).toBeVisible();
});
it('não cria instruções ou eventos quando ausentes', () => {
  const { rerender } = render(<RequestTimeline />);
  expect(screen.getByText('Sem atualizações')).toBeVisible();
  rerender(<RequestTimeline events={active.events} />);
  expect(screen.getByText('Contêiner entregue').closest('li')).toHaveAttribute(
    'aria-current',
    'step',
  );
  expect(screen.getByText(/Próximo/)).toBeVisible();
  expect(screen.getAllByText(/Concluído/)).toHaveLength(2);
  rerender(<CleaningScheduleCard item={{ ...schedule[0]!, guidance: 'Orientação de exemplo' }} />);
  expect(screen.getByText('Orientação de exemplo')).toBeVisible();
});
it('informa todas as situações propostas e o caso desconhecido', () => {
  const { rerender } = render(<RequestStatusBadge status="outro" />);
  expect(screen.getByText('Situação não informada')).toBeVisible();
  for (const [status, description] of situations) {
    rerender(<RequestStatusBadge status={status} />);
    expect(screen.getByText(status)).toHaveAttribute('title', description);
  }
});
it.each([
  ['available', 'Serviço disponível'],
  ['limited', 'Disponibilidade limitada'],
  ['unavailable', 'Serviço temporariamente indisponível'],
  ['unknown', 'Informação não disponível'],
] as const)('comunica disponibilidade %s sem garantir vaga', (level, label) => {
  render(<AvailabilityCard value={{ level }} />);
  expect(screen.getByText(label)).toBeVisible();
  expect(screen.queryByText(/Última atualização/)).toBeNull();
});
it.each([
  ['empty', 'Sem solicitação em andamento', ''],
  ['error', 'Consulta indisponível', 'historico'],
  ['loading', 'Carregando informações…', 'solicitacoes'],
  ['empty', 'Nenhuma ação encontrada', 'cronograma'],
] as const)('apresenta %s em %s', (state, text, path) => {
  mount({ state, path });
  expect(screen.getByText(text)).toBeVisible();
});
it('depende das ações fornecidas, permite desistir e confirma apenas a escolhida', async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  const { rerender } = render(<Details item={{ ...active, actions: [] }} onAction={confirm} />);
  expect(screen.queryByText('Solicitar prorrogação')).toBeNull();
  rerender(<Details item={active} onAction={confirm} />);
  await user.click(button('Solicitar prorrogação'));
  await user.click(button('Desistir'));
  expect(confirm).not.toHaveBeenCalled();
  await user.click(button('Solicitar retirada antecipada'));
  await user.click(button('Confirmar demonstração'));
  expect(confirm).toHaveBeenCalledWith('collect');
  await user.click(button('Solicitar cancelamento'));
  await user.click(button('Simular cancelamento'));
  expect(confirm).toHaveBeenCalledWith('cancel');
  for (const feedback of ['processing', 'failure', 'success'] as const) {
    rerender(<RequestActions actions={['extend']} onAction={confirm} feedback={feedback} />);
    expect(screen.getByRole(feedback === 'failure' ? 'alert' : 'status')).toBeVisible();
  }
});
