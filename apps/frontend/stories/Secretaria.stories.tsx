import { DataTable } from '@/shared/ui/data-display/DataTable';
import { AuditTimeline } from '@/areas/secretaria/Review';
import { type Review, type View } from '@/areas/secretaria/models';
import { Workspace } from './secretaria/Workspace';
import { example, processing } from './secretaria/fixtures';
export default { title: 'Secretaria', parameters: { layout: 'fullscreen' } };
const demo =
  (path = '', review: Review = example.review) =>
  () => <Workspace path={path} data={{ ...example, review }} />;
const list = (view: View, value: 'error' | 'loading' | []) => () => (
  <Workspace path={'/' + view} data={{ ...example, lists: { ...example.lists, [view]: value } }} />
);
export const VisaoGeral = demo();
export const FluxoDeAnalise = demo();
export const Solicitacoes = demo('/solicitacoes');
export const Detalhes = demo('/solicitacoes/analise');
export const Aprovacao = demo('/solicitacoes/analise');
export const Rejeicao = demo('/solicitacoes/analise');
export const Fila = demo('/fila');
export const FluxoDaFila = demo();
export const Prioridade = demo('/solicitacoes/fila-a');
export const Atendimentos = demo('/solicitacoes/em-atendimento');
export const Prorrogacoes = demo('/solicitacoes/prorrogacoes');
export const Retiradas = demo('/solicitacoes/retiradas');
export const Cancelamentos = demo('/solicitacoes/cancelamentos');
export const Historico = demo('/solicitacoes/historico');
export const FilaVazia = list('fila', []);
export const SemSolicitacoes = list('solicitacoes', []);
export const Carregamento = list('solicitacoes', 'loading');
export const Erro = list('solicitacoes', 'error');
export const Processamento = demo('/solicitacoes/analise', processing);
export const Falha = demo('/solicitacoes/analise', async () => 'failure');
export const Conflito = demo('/solicitacoes/analise', async () => 'conflict');
export const SemRegistros = () => (
  <Workspace
    data={{
      ...example,
      summary: { recent: [], metrics: [], tasks: [] },
      lists: {
        solicitacoes: [],
        fila: [],
        'em-atendimento': [],
        prorrogacoes: [],
        retiradas: [],
        cancelamentos: [],
        historico: [],
      },
    }}
  />
);
export const Componentes = () => (
  <main className="sm-stack p-6">
    <h1>Demonstração de componentes administrativos</h1>
    <DataTable
      title="Protocolos de exemplo"
      columns={[
        { label: 'Protocolo', cell: (r) => r.protocol, sort: (r) => r.protocol },
        { label: 'Bairro', cell: (r) => r.district },
      ]}
      rows={example.lists.solicitacoes}
      empty="Sem registros"
    />
    <AuditTimeline events={[{ title: 'Revisão ilustrativa', by: 'Equipe de exemplo' }]} />
  </main>
);
