import { useRef, useState } from 'react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Input, Select, Textarea } from '@/shared/ui/forms/fields';
import { Button } from '@/shared/ui/primitives/button';
import { dateLabel } from '@/shared/ui/data-display/collection';
import { Confirmation } from '../Confirmation';
import { Section } from '../Section';
import type { Area, Container, EquipmentData, Visit } from './models';
import { type Draft, type Errors, validate } from './validation';
import './equipment.css';
const titles = {
  conteineres: 'Cadastrar contêiner',
  manutencoes: 'Registrar manutenção',
  ocorrencias: 'Registrar ocorrência',
};
const fields = {
  code: 'Código operacional',
  asset: 'Número patrimonial',
  description: 'Descrição',
  capacity: 'Capacidade',
  unit: 'Unidade de capacidade',
  notes: 'Observações',
  equipment: 'Contêiner',
  date: 'Data informada',
  expected: 'Previsão de conclusão',
  service: 'Atendimento relacionado',
};
export function EquipmentForm({
  area,
  municipality,
  visit,
  data,
  item,
  equipment,
}: {
  area: Area;
  municipality: string;
  visit: Visit;
  data: EquipmentData;
  item?: Container;
  equipment?: string;
}) {
  const options = data[area].options ?? [];
  const [draft, edit] = useState<Draft>({
    code: item?.code ?? '',
    asset: item?.asset ?? '',
    description: item?.description ?? '',
    capacity: item?.capacity?.toString() ?? '',
    unit: item?.unit ?? '',
    notes: item?.notes ?? '',
    equipment: equipment && options.includes(equipment) ? equipment : '',
    date: '',
    expected: '',
    service: '',
  });
  const [errors, set] = useState<Errors>({});
  const form = useRef<HTMLFormElement>(null);
  const inventory = area === 'conteineres';
  const maintenance = area === 'manutencoes';
  const title = item ? 'Editar contêiner' : titles[area];
  function props(name: keyof Draft, required = false) {
    return {
      name,
      label: fields[name],
      required,
      value: draft[name],
      error: errors[name],
      onChange: (event: { target: { value: string } }) => {
        const next = { ...draft, [name]: event.target.value };
        edit(next);
        if (Object.keys(errors).length) set(validate(area, next, options));
      },
    };
  }
  function check() {
    const issues = validate(area, draft, options);
    set(issues);
    const first = Object.keys(issues)[0];
    if (first) form.current?.querySelector<HTMLElement>('[name=' + first + ']')?.focus();
    return !first;
  }
  const summary = Object.fromEntries(
    (Object.keys(fields) as (keyof Draft)[]).map((key) => [
      fields[key],
      draft[key] && (key === 'date' || key === 'expected' ? dateLabel(draft[key]) : draft[key]),
    ]),
  );
  return (
    <div className="sm-stack">
      <PageHeader
        eyebrow={municipality}
        title={title}
        description={
          inventory
            ? 'A situação operacional depende de avaliação separada.'
            : 'O registro não altera a disponibilidade de equipamentos.'
        }
      />
      <form
        ref={form}
        autoComplete="off"
        className="sm-box sm-stack"
        noValidate
        onSubmit={(event) => event.preventDefault()}
      >
        <h2>{inventory ? 'Identificação e capacidade' : 'Dados do registro'}</h2>
        <p>
          Campos obrigatórios propostos para a demonstração ·{' '}
          {inventory
            ? 'código operacional'
            : maintenance
              ? 'contêiner, descrição e data'
              : 'descrição e data'}
          .
        </p>
        <div className="equipment-fields">
          {inventory ? (
            <>
              <Input {...props('code', true)} />
              <Input {...props('asset')} />
              <Input inputMode="decimal" {...props('capacity')} />
              <Input {...props('unit')} />
            </>
          ) : (
            <>
              <Select {...props('equipment', maintenance)}>
                <option value="">{maintenance ? 'Selecione' : 'Sem vínculo'}</option>
                {options.map((code) => (
                  <option key={code}>{code}</option>
                ))}
              </Select>
              {!maintenance && <Input {...props('service')} />}
              <Input type="date" {...props('date', true)} />
              {maintenance && <Input type="date" {...props('expected')} />}
            </>
          )}
          <div className="equipment-wide">
            <Textarea {...props('description', !inventory)} />
          </div>
          <div className="equipment-wide">
            <Textarea {...props('notes')} />
          </div>
        </div>
        <div className="sm-row">
          <Confirmation
            title={'Revisar · ' + title}
            triggerLabel="Revisar dados"
            beforeOpen={check}
            description="Confira os dados informados. A confirmação não grava informações."
            submit={(_, signal) => data.simulate(signal)}
          >
            <Section title={municipality} values={summary} />
          </Confirmation>
          <Button variant="outline" onClick={() => visit(item ? area + '/' + item.id : area)}>
            Desistir
          </Button>
        </div>
      </form>
    </div>
  );
}
