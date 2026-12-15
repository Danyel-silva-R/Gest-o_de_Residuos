import { useState } from 'react';
import { CalendarDays, ChevronRight, ClipboardList, Container, History, Plus } from 'lucide-react';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Badge, Card } from '@/shared/ui/data-display/display';
import { Alert, EmptyState } from '@/shared/ui/feedback/feedback';
import { Button } from '@/shared/ui/primitives/button';
import { Facts, LocationFields, type Period, PeriodFields, Results, within } from './common';
import {
  type Availability,
  type Cleaning,
  type Collection,
  type Municipality,
  type Profile,
  type ServiceRequest,
  dateLabel,
} from './models';
import { RequestCard } from './Requests';

export function CleaningScheduleCard({ item }: { item: Cleaning }) {
  return (
    <Card className="cp-stack">
      <div className="cp-row">
        <strong>{item.district}</strong>
        <Badge variant="outline">{item.status}</Badge>
      </div>
      <p>{item.description}</p>
      <Facts fields={{ Orientações: item.guidance, 'Última atualização': item.updated }} />
    </Card>
  );
}
function ScheduleList({ rows }: { rows: Collection<Cleaning> }) {
  return (
    <Results items={rows} empty="Nenhuma ação encontrada">
      {(list) =>
        [...new Set(list.map((item) => item.date))].sort().map((date) => (
          <div key={date} className="cp-stack">
            <h3>
              <time dateTime={date}>{dateLabel(date)}</time>
            </h3>
            <div className="cp-grid">
              {list
                .filter((item) => item.date === date)
                .map((item) => (
                  <CleaningScheduleCard key={item.id} item={item} />
                ))}
            </div>
          </div>
        ))
      }
    </Results>
  );
}
export function Schedule({
  places,
  city,
  rows,
}: {
  places: Municipality[];
  city: string;
  rows: Collection<Cleaning>;
}) {
  const [place, select] = useState(city);
  const [district, choose] = useState('');
  const [period, set] = useState<Period>({ from: '', to: '' });
  const filtered = Array.isArray(rows)
    ? rows.filter(
        (item) =>
          item.municipality === place &&
          (!district || item.district === district) &&
          within(item.date, period),
      )
    : rows;
  return (
    <>
      <PageHeader
        title="Cronograma de limpeza"
        description="Consulte as ações por local e período. As datas de exemplo não são oficiais."
      />
      <div className="cp-stack">
        <Card className="cp-fields">
          <LocationFields
            places={places}
            city={place}
            district={district}
            onCity={(v) => {
              choose('');
              select(v);
            }}
            onDistrict={choose}
          />
          <PeriodFields period={period} onChange={set} />
        </Card>
        <h2>Programação em {place}</h2>
        <ScheduleList rows={filtered} />
      </div>
    </>
  );
}
export function AvailabilityCard({ value }: { value: Availability }) {
  const titles = {
    available: 'Serviço disponível',
    limited: 'Disponibilidade limitada',
    unavailable: 'Serviço temporariamente indisponível',
    unknown: 'Informação não disponível',
  };
  return (
    <div className="cp-stack">
      <Alert
        title={titles[value.level]}
        variant={
          value.level === 'available'
            ? 'success'
            : value.level === 'unknown'
              ? 'information'
              : 'warning'
        }
        description="A Secretaria avalia cada pedido. A disponibilidade pode mudar e não garante atendimento imediato."
      />
      {value.updated && <p>Última atualização · {value.updated}</p>}
    </div>
  );
}
export function CitizenProfile({ profile }: { profile: Profile }) {
  return (
    <>
      <PageHeader title="Perfil" description="Dados de exemplo disponíveis apenas para leitura." />
      <div className="cp-grid">
        <Card className="cp-stack">
          <h2>Dados pessoais</h2>
          <Facts
            fields={{
              Nome: profile.name,
              'E-mail': profile.email,
              Telefone: profile.phone,
              Comunicação: profile.communication,
            }}
          />
        </Card>
        <Card className="cp-stack">
          <h2>Preferências de acessibilidade</h2>
          <p>
            Use o botão Acessibilidade no cabeçalho para ajustar o texto, o contraste e o movimento.
          </p>
          <h2>Segurança da conta</h2>
          <p>A alteração da senha e das opções de comunicação ainda está indisponível.</p>
        </Card>
      </div>
    </>
  );
}
const services = [
  ['solicitacoes', 'Minhas solicitações', ClipboardList],
  ['cronograma', 'Cronograma de limpeza', CalendarDays],
  ['disponibilidade', 'Disponibilidade', Container],
  ['historico', 'Histórico', History],
] as const;
export function Home({
  city,
  current,
  cleaning,
  visit,
  open,
}: {
  city: string;
  current?: ServiceRequest;
  cleaning: Collection<Cleaning>;
  visit: (path: string) => void;
  open: (id: string) => void;
}) {
  return (
    <div className="cp-stack">
      <div className="cp-hero">
        <div>
          <p className="overline">Portal do cidadão</p>
          <h1>Olá! Como podemos ajudar?</h1>
          <p>Consulte os serviços de limpeza urbana de {city}.</p>
        </div>
        <Button onClick={() => visit('solicitacoes/nova')}>
          <Plus aria-hidden />
          Solicitar contêiner
        </Button>
      </div>
      <div className="cp-shortcuts">
        {services.map(([path, label, Icon]) => (
          <button key={path} onClick={() => visit(path)}>
            <Icon aria-hidden />
            {label}
            <ChevronRight aria-hidden />
          </button>
        ))}
      </div>
      <div className="cp-grid">
        <section className="cp-stack">
          <h2>Solicitação em andamento</h2>
          {current ? (
            <RequestCard item={current} open={open} />
          ) : (
            <EmptyState
              title="Sem solicitação em andamento"
              description="Quando houver um pedido ativo, ele aparecerá aqui."
            />
          )}
        </section>
        <section className="cp-stack">
          <h2>Próximas ações de limpeza</h2>
          <ScheduleList
            rows={
              Array.isArray(cleaning) ? cleaning.filter((r) => r.municipality === city) : cleaning
            }
          />
        </section>
      </div>
    </div>
  );
}
