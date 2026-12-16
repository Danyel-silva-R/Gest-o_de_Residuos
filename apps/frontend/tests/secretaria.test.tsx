import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import { AccessibilityProvider } from '@/shared/accessibility/AccessibilityProvider';
import { Listing, Overview } from '@/areas/secretaria/Listing';
import { Details } from '@/areas/secretaria/Details';
import { ReviewDialog } from '@/areas/secretaria/Review';
import {
  type MunicipalRequest,
  type Review,
  type ReviewResult,
  type View,
} from '@/areas/secretaria/models';
import { example, processing } from '../stories/secretaria/fixtures';
import { Workspace } from '../stories/secretaria/Workspace';

function mount(path = '') {
  render(
    <ThemeProvider preview="light">
      <AccessibilityProvider preview={{ scale: 100, contrast: false, motion: true }}>
        <Workspace data={example} path={path} />
      </AccessibilityProvider>
    </ThemeProvider>,
  );
  return userEvent.setup();
}
const first = (view: View) => (example.lists[view] as MunicipalRequest[])[0]!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const row = () => within(screen.getAllByRole('row')[1]!);
const trigger = (name: string) => button(name);
const confirm = () => button('Confirmar demonstração');
it('mostra valores externos e filtra pendências sem contar os registros da tabela', async () => {
  const user = mount();
  expect(screen.getAllByRole('row')).toHaveLength(4);
  expect(button(/Pendentes/)).toHaveTextContent('12');
  await user.click(button(/Pendentes/));
  expect(screen.getByLabelText('Situação da solicitação')).toHaveValue('Pendente');
  expect(screen.getByText('Resultados · 1')).toBeVisible();
  await user.click(button('Limpar filtros'));
  expect(screen.getByText('Resultados · 9')).toBeVisible();
});
it('ordena a amostra, pagina, pesquisa e limpa todos os filtros', async () => {
  const user = mount('/solicitacoes');
  expect(screen.getByRole('table', { name: 'Solicitações' })).toBeVisible();
  expect(screen.queryByText('Solicitante de exemplo')).toBeNull();
  await user.click(
    screen.getByRole('columnheader', { name: 'Protocolo' }).querySelector('button')!,
  );
  expect(screen.getByRole('columnheader', { name: 'Protocolo' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  expect(row().getByText('SM-1950')).toBeVisible();
  await user.click(button('Protocolo'));
  expect(row().getByText('SM-2048')).toBeVisible();
  await user.click(button('Solicitada em'));
  await user.click(button('Próxima'));
  expect(screen.getByText('Página 2 de 2')).toBeVisible();
  await user.type(screen.getByRole('searchbox'), '2014');
  await user.selectOptions(screen.getByLabelText('Bairro'), 'Vila Nova');
  fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-01' } });
  fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-11' } });
  expect(screen.getByText('Nenhuma correspondência')).toBeVisible();
  await user.click(button('Limpar filtros'));
  await user.selectOptions(screen.getByLabelText('Situação da solicitação'), 'Aprovada');
  expect(button('SM-2040')).toBeVisible();
}, 15000);
it('preserva ordem da fila, entrada, espera e posição fornecidas', async () => {
  const user = mount();
  await user.click(button('Consultar fila'));
  expect(row().getByText('7')).toBeVisible();
  expect(row().getByText('SM-2014')).toBeVisible();
  expect(screen.getByText('Não informada')).toBeVisible();
  expect(screen.getByText('1 dia')).toBeVisible();
  expect(screen.getAllByRole('columnheader').every((h) => !h.querySelector('button'))).toBe(true);
  await user.selectOptions(screen.getByLabelText('Prioridade'), 'Em avaliação');
  expect(screen.queryByText('SM-2003')).toBeNull();
  await user.click(button('Limpar filtros'));
  fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-11' } });
  expect(row().getByText('SM-2003')).toBeVisible();
  expect(screen.queryByText('7')).toBeNull();
  await user.click(button('SM-2003'));
  expect(screen.queryByText('Analisar prioridade')).toBeNull();
});
it('mostra apenas ações fornecidas e preserva situações desconhecidas', () => {
  const item = { ...first('solicitacoes'), status: 'outra', actions: [] };
  const { rerender } = render(<Listing view="solicitacoes" rows={[item]} open={vi.fn()} />);
  expect(screen.getByText('Situação não informada')).toBeVisible();
  expect(screen.getByText('Sem ações')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'SM-2048' })).toBeNull();
  rerender(<Details item={item} municipality="Exemplo" visit={vi.fn()} review={vi.fn()} />);
  expect(screen.queryByText('Aprovar solicitação')).toBeNull();
  expect(screen.queryByText('Pedido recebido')).toBeNull();
  expect(screen.queryByText('Consultar fila')).toBeNull();
});
it.each([
  ['loading', 'Carregando informações…'],
  ['error', 'Consulta indisponível'],
  [[], 'Fila vazia'],
] as const)('apresenta estado da coleção %s', (state, label) => {
  render(<Listing view="fila" rows={typeof state === 'string' ? state : []} open={vi.fn()} />);
  expect(screen.getByText(label)).toBeVisible();
});
it('não infere totais nem tarefas quando ausentes', () => {
  render(
    <Overview summary={{ recent: [], metrics: [], tasks: [] }} open={vi.fn()} visit={vi.fn()} />,
  );
  expect(screen.getByText('Nenhuma solicitação recente')).toBeVisible();
  expect(screen.queryByText('Pendências operacionais')).toBeNull();
});
it('revisa detalhes e confirma apenas na demonstração', async () => {
  const requests = vi.spyOn(globalThis, 'fetch');
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  const user = mount();
  await user.click(button('Consultar solicitações'));
  await user.click(row().getByRole('button', { name: 'Ações' }));
  await user.click(screen.getByRole('menuitem', { name: 'Analisar' }));
  expect(screen.getByText('Alameda Modelo')).toBeVisible();
  expect(screen.getByText('Solicitante de exemplo')).toBeVisible();
  await user.click(button('Aprovar solicitação'));
  expect(screen.getByText(/não reserva contêiner/)).toBeVisible();
  await user.click(confirm());
  expect(await screen.findByText('Demonstração concluída')).toBeVisible();
  await user.click(button('Concluir'));
  expect(screen.getByText('Pendente')).toBeVisible();
  await user.click(button('Consultar fila'));
  expect(button('SM-2014')).toBeVisible();
  expect(requests).not.toHaveBeenCalled();
  expect(writes).not.toHaveBeenCalled();
});
it.each([
  ['reject', 'Rejeitar solicitação', 'solicitacoes'],
  ['priority', 'Analisar prioridade', 'fila'],
  ['deny', 'Rejeitar prorrogação', 'prorrogacoes'],
] as const)('exige justificativa proposta para %s', async (action, title, view) => {
  const user = userEvent.setup();
  const review = vi.fn<Review>().mockResolvedValue('success');
  render(<ReviewDialog action={action} item={first(view)} review={review} />);
  await user.click(trigger(title));
  await user.click(confirm());
  expect(screen.getByRole('textbox')).toHaveFocus();
  expect(screen.getByRole('textbox')).toHaveAccessibleDescription(/Informe a justificativa/);
  expect(review).not.toHaveBeenCalled();
  await user.type(screen.getByRole('textbox'), 'Exemplo');
  await user.click(confirm());
  expect(review).toHaveBeenCalledWith(first(view).id, action, 'Exemplo', expect.any(AbortSignal));
});
it('evita submissão duplicada e pode interromper a espera sem aplicar retorno tardio', async () => {
  const user = userEvent.setup();
  const review = vi.fn(processing);
  render(<ReviewDialog item={first('solicitacoes')} action="approve" review={review} />);
  await user.click(button('Aprovar solicitação'));
  await user.dblClick(confirm());
  expect(confirm()).toBeDisabled();
  expect(review).toHaveBeenCalledTimes(1);
  await user.click(button('Interromper'));
  expect(review.mock.calls[0]?.[3].aborted).toBe(true);
  await user.click(button('Aprovar solicitação'));
  expect(confirm()).toBeEnabled();
});
it.each(['failure', 'conflict'] as const)(
  'mantém o contexto durante %s',
  async (result: ReviewResult) => {
    const user = userEvent.setup();
    const review = vi.fn<Review>().mockResolvedValue('success');
    if (result === 'failure') review.mockRejectedValueOnce(new Error('interno'));
    else review.mockResolvedValueOnce(result);
    render(<ReviewDialog item={first('solicitacoes')} action="approve" review={review} />);
    await user.click(button('Aprovar solicitação'));
    await user.type(screen.getByRole('textbox'), 'Teste');
    await user.click(confirm());
    expect(screen.getByRole('textbox')).toHaveValue('Teste');
    expect(screen.queryByText('interno')).toBeNull();
    if (result === 'failure') {
      await user.click(button('Tentar novamente'));
      expect(screen.getByText('Demonstração concluída')).toBeVisible();
    } else {
      expect(screen.getByText('Conflito de atualização')).toBeVisible();
      expect(screen.queryByText('Tentar novamente')).toBeNull();
    }
    await user.keyboard('{Escape}');
    await waitFor(() => expect(button('Aprovar solicitação')).toHaveFocus());
  },
);
it.each([
  ['em-atendimento', 'SM-1998', 'CX-DEMO-A'],
  ['prorrogacoes', 'SM-1998', 'Mais um dia'],
  ['retiradas', 'SM-1993', 'Uso encerrado pelo solicitante.'],
  ['cancelamentos', 'SM-1987', 'Revisão operacional informada.'],
  ['historico', 'SM-1950', '28/11/2026'],
] as const)('inspeciona %s sem executar operações', async (view, id, detail) => {
  const user = mount('/solicitacoes/' + view);
  await user.click(button(id));
  expect(screen.getByText(detail)).toBeVisible();
  if (view === 'prorrogacoes' || view === 'retiradas') {
    await user.click(
      button(view === 'prorrogacoes' ? 'Aprovar prorrogação' : 'Encaminhar retirada'),
    );
    await user.click(confirm());
    expect(screen.getByText('Demonstração concluída')).toBeVisible();
    expect(screen.getByText('16/12/2026')).toBeVisible();
  }
});
