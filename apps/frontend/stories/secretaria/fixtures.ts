import type { Context, MunicipalRequest, Review } from '@/areas/secretaria/models';

const pending: MunicipalRequest = {
  id: 'analise',
  protocol: 'SM-2048',
  applicant: 'Solicitante de exemplo',
  district: 'Jardim Azul',
  created: '2026-12-15',
  updated: '15/12 às 10h20',
  status: 'Pendente',
  street: 'Alameda Modelo',
  number: 'S/N',
  extra: 'Lote de exemplo',
  landmark: 'Praça fictícia',
  description: 'Pedido de contêiner para limpeza de quintal.',
  additional: 'Acesso pela entrada lateral.',
  notes: 'Dados de demonstração.',
  actions: ['details', 'history', 'approve', 'reject', 'queue'],
  events: [
    {
      title: 'Pedido recebido',
      date: '15/12/2026 às 10h20',
      by: 'Portal de exemplo',
      description: 'Aguardando análise da Secretaria.',
    },
  ],
};
const first: MunicipalRequest = {
  id: 'fila-a',
  protocol: 'SM-2014',
  district: 'Vila Nova',
  status: 'Em fila',
  created: '2026-12-12',
  actions: ['details', 'priority', 'history'],
  queue: {
    entered: '2026-12-14',
    position: 7,
    waiting: '1 dia',
    priority: 'Em avaliação',
    context: 'Revisão operacional solicitada no exemplo.',
    events: [{ title: 'Avaliação solicitada', date: '14/12/2026', by: 'Equipe de exemplo' }],
  },
};
const second: MunicipalRequest = {
  id: 'fila-b',
  protocol: 'SM-2003',
  district: 'Jardim Azul',
  status: 'Em fila',
  created: '2026-12-10',
  actions: ['details'],
  queue: { entered: '2026-12-11' },
};
const approved: MunicipalRequest = {
  id: 'aprovado',
  protocol: 'SM-2040',
  district: 'Centro',
  status: 'Aprovada',
  created: '2026-12-13',
  actions: ['details', 'queue'],
  updated: '14/12 às 13h',
};
const extension: MunicipalRequest = {
  id: 'prazo',
  protocol: 'SM-1998',
  district: 'Centro',
  status: 'Em atendimento',
  created: '2026-12-09',
  container: 'CX-DEMO-A',
  delivery: '14/12/2026',
  plannedPickup: '16/12/2026',
  actions: ['details', 'extend', 'deny', 'history'],
  extension: {
    reference: 'PR-18',
    date: '2026-12-15',
    state: 'Aguardando análise',
    requested: 'Mais um dia',
    reason: 'Limpeza ainda em andamento.',
    events: [{ title: 'Prorrogação solicitada', date: '15/12/2026' }],
  },
};
const pickup: MunicipalRequest = {
  id: 'coleta',
  protocol: 'SM-1993',
  district: 'Vila Nova',
  status: 'Em atendimento',
  created: '2026-12-08',
  container: 'CX-DEMO-B',
  delivery: '14/12/2026',
  plannedPickup: '16/12/2026',
  actions: ['details', 'forward'],
  earlyPickup: {
    reference: 'RA-11',
    date: '2026-12-15',
    state: 'Em consulta',
    reason: 'Uso encerrado pelo solicitante.',
  },
};
const cancelled: MunicipalRequest = {
  id: 'cancelado',
  protocol: 'SM-1987',
  district: 'Centro',
  status: 'Cancelada',
  created: '2026-12-06',
  applicant: 'Pessoa de exemplo',
  actions: ['details', 'history'],
  cancellation: {
    reference: 'CA-07',
    date: '2026-12-08',
    state: 'Cancelamento registrado',
    previous: 'Agendada',
    reason: 'Serviço não é mais necessário.',
    effects: 'Revisão operacional informada.',
    events: [{ date: '08/12/2026', title: 'Cancelamento registrado' }],
  },
};
const rejected: MunicipalRequest = {
  id: 'rejeitado',
  protocol: 'SM-1977',
  district: 'Centro',
  status: 'Rejeitada',
  created: '2026-12-07',
  actions: ['details', 'history'],
  events: [{ title: 'Análise encerrada', by: 'Equipe de exemplo' }],
};
const done: MunicipalRequest = {
  id: 'concluido',
  protocol: 'SM-1950',
  district: 'Jardim Azul',
  status: 'Concluída',
  created: '2026-11-23',
  actions: ['details', 'history'],
  pickup: '28/11/2026',
  delivery: '26/11/2026',
};
export const example: Context = {
  municipality: 'Vale das Sementes',
  summary: {
    updated: '15/12/2026 às 10h30',
    metrics: [
      { label: 'Pendentes', value: 12, view: 'solicitacoes', status: 'Pendente' },
      { label: 'Na fila', value: 8, view: 'fila' },
      { label: 'Em atendimento', value: 6, view: 'em-atendimento' },
      { label: 'Prorrogações', value: 3, view: 'prorrogacoes' },
      { label: 'Retiradas antecipadas', value: 2, view: 'retiradas' },
    ],
    recent: [pending, approved, first],
    tasks: [
      { label: 'Analisar pedidos de prorrogação', view: 'prorrogacoes' },
      { label: 'Conferir pedidos de retirada', view: 'retiradas' },
    ],
  },
  lists: {
    solicitacoes: [pending, approved, first, second, extension, pickup, rejected, cancelled, done],
    fila: [first, second],
    'em-atendimento': [extension, pickup],
    prorrogacoes: [extension],
    retiradas: [pickup],
    cancelamentos: [cancelled],
    historico: [rejected, cancelled, done],
  },
  review: async () => 'success',
};
export const processing: Review = (_id, _action, _note, signal) =>
  new Promise((resolve) =>
    signal.addEventListener('abort', () => resolve('failure'), { once: true }),
  );
