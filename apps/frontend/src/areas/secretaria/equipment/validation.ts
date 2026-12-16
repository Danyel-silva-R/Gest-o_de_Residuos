import type { Area, ContainerDraft, MaintenanceDraft, OccurrenceDraft } from './models';
export type Draft = ContainerDraft & MaintenanceDraft & OccurrenceDraft;
export type Errors = Partial<Record<keyof Draft, string>>;
function validDate(value: string) {
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function validate(area: Area, draft: Draft, options: string[]): Errors {
  const errors: Errors = {};
  if (area === 'conteineres') {
    if (!draft.code.trim()) errors.code = 'Informe o código operacional.';
    const number = draft.capacity.trim().replace(',', '.');
    if (
      number &&
      (!/^\d+(\.\d+)?$/.test(number) || !Number.isFinite(Number(number)) || Number(number) <= 0)
    )
      errors.capacity = 'Informe um número positivo.';
    if (number && !draft.unit.trim()) errors.unit = 'Informe a unidade da capacidade.';
    if (!number && draft.unit.trim()) errors.capacity = 'Informe a capacidade para esta unidade.';
  } else {
    if ((area === 'manutencoes' || draft.equipment) && !options.includes(draft.equipment))
      errors.equipment = 'Selecione um equipamento da lista.';
    if (!draft.description.trim()) errors.description = 'Descreva o problema.';
    if (!validDate(draft.date)) errors.date = 'Informe uma data válida.';
    if (
      area === 'manutencoes' &&
      draft.expected &&
      (!validDate(draft.expected) || draft.expected < draft.date)
    )
      errors.expected = 'Informe uma previsão válida a partir da data informada.';
  }
  return errors;
}
