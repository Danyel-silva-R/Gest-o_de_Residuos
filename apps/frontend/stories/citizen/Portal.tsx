import { useState } from 'react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { CitizenLayout } from '@/app/layouts/CitizenLayout';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Alert } from '@/shared/ui/feedback/feedback';
import { Button } from '@/shared/ui/primitives/button';
import { AvailabilityCard, CitizenProfile, Home, Schedule } from '@/areas/citizen/Services';
import { Details, Requests } from '@/areas/citizen/Requests';
import { NewRequest } from '@/areas/citizen/NewRequest';
import type { Availability, Draft, Feedback, ServiceRequest } from '@/areas/citizen/models';
import { active, city, current, past, places, profile, schedule } from './fixtures';
import '@/areas/citizen/citizen.css';

type Options = {
  path?: string;
  state?: 'empty' | 'loading' | 'error';
  level?: Availability['level'];
  feedback?: Feedback;
};
function ExampleDetail({ record, initial }: { record?: ServiceRequest; initial?: Feedback }) {
  const { id } = useParams();
  const item = [record, ...current, ...past].find((r) => r?.id === id);
  const [feedback, set] = useState(initial);
  return item ? (
    <Details item={item} feedback={feedback} onAction={() => set('success')} />
  ) : (
    <PageHeader title="Exemplo não encontrado" />
  );
}
function Flow({ state, level = 'limited', feedback }: Options) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>();
  const [confirmed, confirm] = useState(false);
  const visit = (path: string) => navigate('/cidadao' + (path ? '/' + path : ''));
  const open = (id: string) => visit('solicitacoes/' + id);
  const create = () => {
    confirm(false);
    visit('solicitacoes/nova');
  };
  const choice = pathname.split('/')[2] || 'inicio';
  const selected =
    choice === 'historico' ? 'solicitacoes' : choice === 'disponibilidade' ? 'inicio' : choice;
  const source = state === 'empty' ? [] : state;
  const result: ServiceRequest | undefined = draft
    ? {
        id: 'exemplo',
        status: 'Pendente',
        location: [
          draft.street,
          draft.number,
          draft.extra,
          draft.landmark,
          draft.district,
          draft.municipality,
        ]
          .filter(Boolean)
          .join(', '),
        description: draft.description,
        notes: draft.notes,
        next: 'Análise da Secretaria',
      }
    : undefined;
  return (
    <>
      <aside aria-label="Ambiente de exemplo" className="cp-notice">
        Demonstração · Dados fictícios. Nenhum pedido será enviado.
      </aside>
      <CitizenLayout
        institution={{ municipality: city }}
        active={selected}
        onNavigate={(item) => visit(item.id === 'inicio' ? '' : item.id)}
      >
        <Routes>
          <Route
            path="/cidadao"
            element={
              <Home
                city={city}
                current={state ? undefined : active}
                cleaning={source ?? schedule.slice(0, 1)}
                visit={(path) => {
                  confirm(false);
                  visit(path);
                }}
                open={open}
              />
            }
          />
          <Route
            path="/cidadao/solicitacoes/nova"
            element={
              confirmed ? (
                <div className="cp-stack">
                  <PageHeader title="Confirmação demonstrativa" />
                  <Alert
                    variant="success"
                    title="Revisão concluída"
                    description="Nenhum protocolo foi gerado e nenhum dado saiu desta demonstração."
                  />
                  <div>
                    <Button onClick={() => open('exemplo')}>Ver detalhes da demonstração</Button>
                  </div>
                </div>
              ) : (
                <NewRequest
                  places={places}
                  city={city}
                  onReview={(value) => {
                    setDraft(value);
                    confirm(true);
                    document.getElementById('conteudo')?.focus();
                  }}
                />
              )
            }
          />
          <Route
            path="/cidadao/solicitacoes"
            element={
              <Requests key="current" items={source ?? current} open={open} create={create} />
            }
          />
          <Route
            path="/cidadao/solicitacoes/:id"
            element={<ExampleDetail record={result} initial={feedback} />}
          />
          <Route
            path="/cidadao/historico"
            element={
              <Requests key="history" history items={source ?? past} open={open} create={create} />
            }
          />
          <Route
            path="/cidadao/cronograma"
            element={<Schedule places={places} city={city} rows={source ?? schedule} />}
          />
          <Route path="/cidadao/perfil" element={<CitizenProfile profile={profile} />} />
          <Route
            path="/cidadao/disponibilidade"
            element={
              <>
                <PageHeader title="Disponibilidade de contêineres" description={city} />
                <AvailabilityCard
                  value={{ level, updated: level === 'unknown' ? undefined : '14/12/2026 às 10h' }}
                />
              </>
            }
          />
        </Routes>
      </CitizenLayout>
    </>
  );
}
export function Portal({ path = '', ...props }: Options) {
  return (
    <MemoryRouter initialEntries={['/cidadao' + (path ? '/' + path : '')]}>
      <Flow {...props} />
    </MemoryRouter>
  );
}
