import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import { AccessibilityProvider } from '@/shared/accessibility/AccessibilityProvider';
import { Workspace } from '../stories/secretaria/Workspace';
import { example } from '../stories/secretaria/fixtures';
import { sample } from '../stories/secretaria/equipment';
import { validate } from '@/areas/secretaria/equipment/validation';
import type { EquipmentData } from '@/areas/secretaria/equipment/models';
function mount(path = 'conteineres', equipment: EquipmentData = sample) {
  render(
    <ThemeProvider preview="light">
      <AccessibilityProvider preview={{ scale: 100, contrast: false, motion: true }}>
        <Workspace data={example} path={'/' + path} equipment={equipment} />
      </AccessibilityProvider>
    </ThemeProvider>,
  );
}
const click = (label: string) => fireEvent.click(screen.getByText(label, { exact: true }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp('^' + label + '( |$)')), { target: { value } });
const confirm = () => click('Confirmar demonstração');
const success = async () => {
  confirm();
  await screen.findByText('Demonstração concluída');
  click('Concluir');
};
it('separa consolidado de amostra, ordena e filtra por patrimônio, local, situação e atualização', () => {
  mount();
  expect(screen.getByText('24')).toBeVisible();
  click('Identificação');
  expect(within(screen.getAllByRole('row')[1]!).getByText('CX-Cedro')).toBeVisible();
  click('Próxima');
  expect(screen.getAllByRole('row')).toHaveLength(2);
  fill('Buscar', 'pat 407');
  fill('Último local', 'Pátio Norte');
  fill('Situação', 'Disponível');
  fill('De', '2026-05-12');
  expect(screen.getByText('CX-Cedro')).toBeVisible();
  fill('Até', '2026-05-11');
  expect(screen.getByText('Sem correspondências')).toBeVisible();
  click('Limpar filtros');
  click('Atualização');
  expect(screen.getAllByRole('row')).toHaveLength(6);
});
it('admite quantidades variáveis e distingue estados dos indicadores', () => {
  mount(undefined, {
    ...sample,
    conteineres: {
      rows: Array.from({ length: 13 }, (_, i) => ({ id: 'amostra-' + i, code: 'Lote ' + i })),
      metrics: [
        { label: 'Disponíveis', value: null },
        { label: 'Reservados', value: 0 },
        { label: 'Em uso', value: 'na' },
        { label: 'Outros' },
      ],
    },
  });
  for (const value of ['Desconhecido', '0', 'Não se aplica', 'Não informado'])
    expect(screen.getAllByText(value).length).toBeGreaterThan(0);
  expect(screen.getByText(/Resultados · 13/)).toBeVisible();
  expect(screen.queryByText('Cadastrar contêiner')).toBeNull();
});
it('não oferece ações ausentes nem inventa eventos ou local', () => {
  mount();
  click('Próxima');
  click('CX-Pinhal');
  expect(screen.getByText('Situação desconhecida')).toBeVisible();
  expect(screen.getByText('Não informado')).toBeVisible();
  expect(screen.queryByText('Editar informações')).toBeNull();
  click('Consultar histórico');
  expect(screen.getByText('Sem eventos informados.')).toBeVisible();
  click('Voltar aos detalhes');
  click('Voltar à lista');
});
it('preserva ordem do histórico e referências', () => {
  mount('conteineres/cedro/historico');
  const events = screen.getAllByRole('listitem');
  expect(events.findIndex((x) => x.textContent.includes('Vistoria'))).toBeLessThan(
    events.findIndex((x) => x.textContent.includes('Cadastro')),
  );
  expect(screen.getByText(/SM-2048/)).toBeVisible();
});
it('consulta restrições e pede justificativa sem reativação automática', async () => {
  mount();
  click('Somente com restrições');
  expect(screen.getByText(/MN-411/)).toBeVisible();
  click('CX-Rio');
  click('Retirar de circulação');
  confirm();
  expect(screen.getByText('Erro: Informe a justificativa.')).toBeVisible();
  fill('Justificativa', 'Demonstração');
  await success();
  expect(screen.getByText('Indisponível')).toBeVisible();
});
it('valida cadastro e permite desistir', async () => {
  mount();
  click('Cadastrar contêiner');
  click('Revisar dados');
  expect(screen.getByText('Erro: Informe o código operacional.')).toBeVisible();
  fill('Código operacional', 'VERDE');
  fill('Capacidade', '-2');
  click('Revisar dados');
  expect(screen.getByText('Erro: Informe um número positivo.')).toBeVisible();
  fill('Capacidade', '1,5');
  fill('Unidade', 'm³');
  click('Revisar dados');
  await success();
  click('Desistir');
  expect(screen.queryByText('VERDE')).toBeNull();
});
it('edita somente dados cadastrais e preserva a origem', async () => {
  mount('conteineres/cedro');
  click('Editar informações');
  expect(screen.getByDisplayValue('PAT 407')).toBeVisible();
  fill('Código operacional', 'Outro');
  click('Revisar dados');
  await success();
  click('Desistir');
  expect(screen.getByText('Disponível')).toBeVisible();
});
it('valida elegibilidade recebida, data e previsão', async () => {
  mount('manutencoes/novo');
  click('Revisar dados');
  expect(screen.getByText('Erro: Selecione um equipamento da lista.')).toBeVisible();
  expect(screen.queryByRole('option', { name: 'CX-Rio' })).toBeNull();
  fill('Contêiner', 'CX-Cedro');
  fill('Descrição', 'Teste');
  fill('Data informada', '2026-05-12');
  fill('Previsão', '2026-05-11');
  click('Revisar dados');
  expect(screen.getByText(/Informe uma previsão/)).toBeVisible();
  fill('Previsão', '2026-05-13');
  click('Revisar dados');
  await success();
});
it('rejeita data inexistente e unidade isolada', () => {
  const draft = {
    code: 'a',
    unit: 'L',
    capacity: '',
    asset: '',
    description: 'x',
    notes: '',
    equipment: '',
    date: '2026-02-29',
    service: '',
    expected: '',
  };
  expect(validate('ocorrencias', draft, []).date).toBeTruthy();
  expect(validate('conteineres', draft, []).capacity).toBeTruthy();
});
it('aceita ocorrência sem equipamento e mantém os dados após falha', async () => {
  const simulate = vi
    .fn<EquipmentData['simulate']>()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue('success');
  mount('ocorrencias', { ...sample, simulate });
  click('Registrar ocorrência');
  fill('Descrição', 'Interdição');
  fill('Data informada', '2026-05-11');
  fill('Atendimento', 'AT-215');
  click('Revisar dados');
  confirm();
  await screen.findByText('Tentar novamente');
  expect(screen.getByDisplayValue('Interdição')).toBeInTheDocument();
  click('Tentar novamente');
  await screen.findByText('Demonstração concluída');
});
it.each([
  ['manutencoes', 'MN-410', 'Concluir manutenção', 'Em andamento'],
  ['ocorrencias', 'OC-621', 'Resolver ocorrência', 'Em análise'],
])('ações fornecidas em %s não alteram situação', async (area, ref, action, status) => {
  mount(area);
  click(ref);
  click(action);
  await success();
  expect(screen.getByText(status)).toBeVisible();
});
it('não repete submissão e ignora resultado após interrupção', async () => {
  let finish = () => {};
  const simulate = vi
    .fn<EquipmentData['simulate']>()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve('success');
        }),
    )
    .mockResolvedValue('conflict');
  mount('conteineres/cedro', { ...sample, simulate });
  click('Informar indisponibilidade');
  fill('Justificativa', 'Vistoria');
  confirm();
  confirm();
  expect(simulate).toHaveBeenCalledTimes(1);
  click('Interromper');
  expect(simulate.mock.calls[0]?.[0].aborted).toBe(true);
  click('Informar indisponibilidade');
  fill('Justificativa', 'Revisar');
  confirm();
  await screen.findByText('Conflito de atualização');
  await act(async () => finish());
  await waitFor(() => expect(screen.queryByText('Demonstração concluída')).toBeNull());
});
