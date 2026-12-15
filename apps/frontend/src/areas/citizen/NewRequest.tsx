import { type FormEvent, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Card } from '@/shared/ui/data-display/display';
import { Alert, Progress } from '@/shared/ui/feedback/feedback';
import { Input, Textarea } from '@/shared/ui/forms/fields';
import { Button } from '@/shared/ui/primitives/button';
import { Facts, LocationFields } from './common';
import type { Draft, Municipality } from './models';

const titles = ['Local do atendimento', 'Informações da solicitação', 'Revisão'];
const labels = {
  municipality: 'Município',
  district: 'Bairro',
  street: 'Logradouro',
  number: 'Número',
  extra: 'Complemento',
  landmark: 'Ponto de referência',
  description: 'Descrição da necessidade',
  notes: 'Informações complementares',
};
const required: (keyof Draft)[][] = [['municipality', 'district', 'street'], ['description'], []];
export function NewRequest({
  places,
  city,
  onReview,
}: {
  places: Municipality[];
  city: string;
  onReview: (draft: Draft) => void;
}) {
  const [draft, set] = useState<Draft>({
    municipality: city,
    district: '',
    street: '',
    number: '',
    extra: '',
    landmark: '',
    description: '',
    notes: '',
  });
  const [step, go] = useState(0);
  const [errors, report] = useState<Partial<Record<keyof Draft, string>>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    const first = Object.keys(errors)[0];
    if (first) document.getElementById(first)?.focus();
    else if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [errors, step]);
  function update(key: keyof Draft, value: string) {
    set({ ...draft, [key]: value, ...(key === 'municipality' ? { district: '' } : {}) });
  }
  function props(key: keyof Draft) {
    return {
      id: key,
      label: labels[key],
      value: draft[key],
      required: required[step]?.includes(key),
      error: draft[key].trim() ? undefined : errors[key],
      onChange: (e: { target: { value: string } }) => update(key, e.target.value),
    };
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const missing = required[step]?.filter((key) => !draft[key].trim()) ?? [];
    report(
      Object.fromEntries(
        missing.map((key) => [key, 'Preencha o campo ' + labels[key].toLowerCase() + '.']),
      ),
    );
    if (missing.length) return;
    if (step === 2) onReview(draft);
    else go(step + 1);
  }
  return (
    <div className="cp-wizard">
      <PageHeader
        title="Solicitar contêiner"
        description="Demonstração. Use somente dados fictícios."
      />
      <Card>
        <form autoComplete="off" noValidate method="dialog" onSubmit={submit} className="cp-stack">
          <Progress
            value={Math.round(((step + 1) * 100) / 3)}
            label={'Etapa ' + (step + 1) + ' de 3'}
          />
          <h2 tabIndex={-1} ref={heading}>
            {titles[step]}
          </h2>
          {step === 0 && (
            <div className="cp-fields">
              <LocationFields
                required
                places={places}
                city={draft.municipality}
                district={draft.district}
                onCity={(v) => update('municipality', v)}
                onDistrict={(v) => update('district', v)}
                errors={{
                  municipality: draft.municipality ? undefined : errors.municipality,
                  district: draft.district ? undefined : errors.district,
                }}
              />
              {(['street', 'number', 'extra', 'landmark'] as const).map((k) => (
                <Input key={k} {...props(k)} />
              ))}
            </div>
          )}
          {step === 1 && (
            <>
              <Textarea {...props('description')} rows={4} />
              <Textarea {...props('notes')} rows={3} />
              <Alert
                title="Antes de usar o contêiner"
                description="Consulte a Secretaria sobre os materiais permitidos e os limites de volume."
              />
            </>
          )}
          {step === 2 && (
            <>
              <Facts
                fields={Object.fromEntries(
                  (Object.keys(labels) as (keyof Draft)[]).map((k) => [labels[k], draft[k]]),
                )}
              />
              <Alert
                title="Análise da Secretaria"
                description="O atendimento depende de análise e disponibilidade. A demonstração não envia dados nem reserva um contêiner."
              />
            </>
          )}
          <div className="cp-row">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  report({});
                  go(step - 1);
                }}
              >
                Voltar
              </Button>
            )}
            <Button type="submit">
              {step === 2
                ? 'Confirmar demonstração'
                : step === 1
                  ? 'Revisar solicitação'
                  : 'Continuar'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
