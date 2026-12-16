import type { Collection } from '@/shared/ui/data-display/collection';

export type AuditEvent = {
  title: string;
  date?: string;
  by?: string;
  request?: string;
  extra?: string;
  description?: string;
};
export type AvailableAction =
  | 'details'
  | 'history'
  | 'queue'
  | 'approve'
  | 'reject'
  | 'priority'
  | 'extend'
  | 'deny'
  | 'forward';
export type Decision = Exclude<AvailableAction, 'details' | 'history' | 'queue'>;
export type ReviewResult = 'success' | 'failure' | 'conflict';
export type Review = (
  id: string,
  action: Decision,
  note: string,
  signal: AbortSignal,
) => Promise<ReviewResult>;
export type QueueEntry = {
  entered: string;
  position?: number;
  priority?: string;
  waiting?: string;
  context?: string;
  events?: AuditEvent[];
};
export type Operation = {
  reference: string;
  date: string;
  state: string;
  reason?: string;
  events?: AuditEvent[];
};
export type ExtensionRequest = Operation & { requested?: string };
export type CancellationRecord = Operation & { previous?: string; effects?: string };
export type MunicipalRequest = {
  id: string;
  protocol: string;
  district: string;
  created: string;
  status: string;
  updated?: string;
  actions: AvailableAction[];
  applicant?: string;
  contact?: string;
  street?: string;
  number?: string;
  extra?: string;
  landmark?: string;
  description?: string;
  notes?: string;
  additional?: string;
  delivery?: string;
  pickup?: string;
  plannedDelivery?: string;
  plannedPickup?: string;
  container?: string;
  events?: AuditEvent[];
  queue?: QueueEntry;
  extension?: ExtensionRequest;
  earlyPickup?: Operation;
  cancellation?: CancellationRecord;
};
export const titles = {
  solicitacoes: 'Solicitações',
  fila: 'Fila de atendimento',
  'em-atendimento': 'Em atendimento',
  prorrogacoes: 'Prorrogações',
  retiradas: 'Retiradas antecipadas',
  cancelamentos: 'Cancelamentos',
  historico: 'Histórico',
};
export type View = keyof typeof titles;
export type OperationalSummary = {
  updated?: string;
  metrics: { label: string; value: number; view: View; status?: string }[];
  tasks: { label: string; view: View }[];
  recent: Collection<MunicipalRequest>;
};
export type Context = {
  municipality: string;
  summary: OperationalSummary;
  lists: Record<View, Collection<MunicipalRequest>>;
  review: Review;
};
export type Open = (item: MunicipalRequest, section?: 'history' | 'review') => void;
export type Visit = (view: View, status?: string) => void;
