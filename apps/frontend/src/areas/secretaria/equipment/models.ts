import type { Collection } from '@/shared/ui/data-display/collection';
import type { AuditEvent, ReviewResult } from '../models';
export const names = {
  conteineres: 'Contêineres',
  manutencoes: 'Manutenções',
  ocorrencias: 'Ocorrências',
};
export type Area = keyof typeof names;
export type ContainerLocation = { place: string; updated?: string };
export type OperationalRestriction = {
  reason: string;
  since?: string;
  expected?: string;
  maintenance?: string;
  occurrence?: string;
};
export type ContainerDraft = {
  code: string;
  asset: string;
  description: string;
  capacity: string;
  unit: string;
  notes: string;
};
export type OccurrenceDraft = {
  equipment: string;
  description: string;
  date: string;
  notes: string;
  service: string;
};
export type MaintenanceDraft = Omit<OccurrenceDraft, 'service'> & { expected: string };
type Base = {
  id: string;
  status?: string;
  description?: string;
  notes?: string;
  updated?: string;
  events?: AuditEvent[];
};
export type Container = Base & {
  code: string;
  asset?: string;
  capacity?: number;
  unit?: string;
  location?: ContainerLocation;
  condition?: string;
  service?: string;
  request?: string;
  pickup?: string;
  restriction?: OperationalRestriction;
  actions?: ('edit' | 'maintenance' | 'occurrence' | 'restrict' | 'reactivate' | 'withdraw')[];
};
type Entry = Base & { reference: string; date: string; responsible?: string };
export type Maintenance = Entry & {
  equipment: string;
  expected?: string;
  completed?: string;
  actions?: ('start' | 'finish' | 'cancel')[];
};
export type Occurrence = Entry & {
  equipment?: string;
  service?: string;
  actions?: ('analyze' | 'resolve')[];
};
export type RecordItem = Container | Maintenance | Occurrence;
export const labels = {
  edit: 'Editar informações',
  maintenance: 'Registrar manutenção',
  occurrence: 'Registrar ocorrência',
  restrict: 'Informar indisponibilidade',
  reactivate: 'Reativar equipamento',
  withdraw: 'Retirar de circulação',
  start: 'Iniciar manutenção',
  finish: 'Concluir manutenção',
  cancel: 'Cancelar manutenção',
  analyze: 'Analisar ocorrência',
  resolve: 'Resolver ocorrência',
};
export type Action = keyof typeof labels;
export type Summary = { label: string; value?: number | null | 'na' };
export type Section<T> = {
  rows: Collection<T>;
  metrics?: Summary[];
  updated?: string;
  create?: boolean;
  options?: string[];
};
export type EquipmentData = {
  conteineres: Section<Container>;
  manutencoes: Section<Maintenance>;
  ocorrencias: Section<Occurrence>;
  simulate: (signal: AbortSignal) => Promise<ReviewResult>;
};
export type Visit = (path: string, equipment?: string) => void;
export function identifier(row: RecordItem) {
  return 'code' in row ? row.code : row.reference;
}
