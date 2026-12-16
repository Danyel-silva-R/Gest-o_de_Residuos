import { EquipmentPages } from './EquipmentPages';
import type { Area, EquipmentData } from '@/areas/secretaria/equipment/models';
import { useState } from 'react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { MunicipalLayout } from '@/app/layouts/MunicipalLayout';
import { PageHeader } from '@/app/layouts/PageFrame';
import { Details } from '@/areas/secretaria/Details';
import { Listing, Overview } from '@/areas/secretaria/Listing';
import { type Context, type Open, type View, type Visit, titles } from '@/areas/secretaria/models';
import '@/areas/secretaria/secretaria.css';

const root = '/secretaria/municipio-exemplo';
const destinations: Record<string, Area> = {
  conteineres: 'conteineres',
  manutencao: 'manutencoes',
  ocorrencias: 'ocorrencias',
};
type Props = { data: Context; equipment?: EquipmentData };
function Pages({ data, equipment }: Props) {
  const navigate = useNavigate();
  const { pathname, state, key } = useLocation();
  const [notice, setNotice] = useState('');
  const view = pathname.split('/').at(-1) ?? '';
  const segment = pathname.slice(root.length + 1).split('/')[0];
  const module = equipment && Object.entries(destinations).find(([, path]) => path === segment);
  const active =
    module?.[0] ?? (pathname === root ? 'resumo' : view === 'fila' ? 'fila' : 'solicitacoes');
  const visit: Visit = (name, status) => {
    setNotice('');
    navigate(
      root + '/' + (name === 'fila' || name === 'solicitacoes' ? name : 'solicitacoes/' + name),
      { state: { status } },
    );
  };
  const open: Open = (item, section) =>
    navigate(root + '/solicitacoes/' + item.id, { state: { section } });
  const record = Object.values(data.lists)
    .flatMap((list) => (Array.isArray(list) ? list : []))
    .find((r) => r.id === view);
  return (
    <>
      <aside aria-label="Ambiente de demonstração" className="sm-notice">
        Demonstração da Secretaria · Dados fictícios e ações sem efeito real
      </aside>
      <MunicipalLayout
        institution={{
          municipality: data.municipality,
          organization: 'Secretaria de Meio Ambiente',
        }}
        active={active}
        onNavigate={(item) => {
          if (equipment && destinations[item.id]) {
            setNotice('');
            navigate(root + '/' + destinations[item.id]);
          } else if (item.id === 'resumo') {
            setNotice('');
            navigate(root);
          } else if (item.id === 'fila' || item.id === 'solicitacoes') visit(item.id);
          else setNotice(item.label);
        }}
      >
        {notice ? (
          <PageHeader title={notice} description="Esta área não faz parte da demonstração." />
        ) : module && equipment ? (
          <EquipmentPages
            key={key}
            area={module[1]}
            data={equipment}
            municipality={data.municipality}
            root={root}
          />
        ) : (
          <>
            {active === 'solicitacoes' && (
              <nav className="sm-nav" aria-label="Consultas da Secretaria">
                {(Object.keys(titles) as View[])
                  .filter((v) => v !== 'fila')
                  .map((v) => (
                    <button
                      key={v}
                      aria-current={v === view ? 'page' : undefined}
                      onClick={() => visit(v)}
                    >
                      {v === 'solicitacoes' ? 'Todas' : titles[v]}
                    </button>
                  ))}
              </nav>
            )}
            <Routes>
              <Route
                path={root}
                element={<Overview summary={data.summary} visit={visit} open={open} />}
              />
              {(Object.keys(titles) as View[]).map((v) => (
                <Route
                  key={v}
                  path={
                    root + '/' + (v === 'fila' || v === 'solicitacoes' ? v : 'solicitacoes/' + v)
                  }
                  element={
                    <Listing
                      key={key}
                      view={v}
                      rows={data.lists[v]}
                      open={open}
                      initialStatus={state?.status}
                    />
                  }
                />
              ))}
              <Route
                path={root + '/solicitacoes/:id'}
                element={
                  record ? (
                    <Details
                      key={key}
                      item={record}
                      municipality={data.municipality}
                      review={data.review}
                      visit={visit}
                      section={state?.section}
                    />
                  ) : (
                    <PageHeader title="Exemplo indisponível" />
                  )
                }
              />
            </Routes>
          </>
        )}
      </MunicipalLayout>
    </>
  );
}
export function Workspace({ data, equipment, path = '' }: Props & { path?: string }) {
  return (
    <MemoryRouter initialEntries={[root + path]}>
      <Pages data={data} equipment={equipment} />
    </MemoryRouter>
  );
}
