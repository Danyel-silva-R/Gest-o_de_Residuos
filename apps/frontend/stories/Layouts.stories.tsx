import { Construction, FolderOpen, Leaf } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AdministrativeHeader, MobileNavigation, Sidebar } from '@/app/layouts/AdministrativeShell';
import { CitizenLayout } from '@/app/layouts/CitizenLayout';
import { MunicipalLayout } from '@/app/layouts/MunicipalLayout';
import { PageContainer, PageHeader } from '@/app/layouts/PageFrame';
import { PlatformLayout } from '@/app/layouts/PlatformLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { type Destination, navigation } from '@/app/layouts/navigation';
import { Home, Notice } from '@/areas/public/pages';
import { Card, Separator } from '@/shared/ui/data-display/display';
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback/feedback';

export default {
  title: 'Layouts',
  decorators: [
    (Story: () => ReactNode) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};
const institution = {
  municipality: 'Vila das Folhas',
  organization: 'Município fictício · Demonstração',
};
const profile: Destination = {
  id: 'perfil',
  label: 'Perfil',
  group: 'Conta',
  available: false,
  icon: Leaf,
};
type Area = keyof typeof navigation;

function Example({ area, collapsed = false }: { area: Area; collapsed?: boolean }) {
  const [active, setActive] = useState<Destination>(navigation[area][0] ?? profile);
  const props = { active: active.id, onNavigate: setActive };
  const general = active.id === 'inicio' || active.id === 'resumo';
  const content = (
    <>
      <PageHeader
        eyebrow="Ambiente de demonstração"
        title={active.label}
        description={
          area === 'citizen'
            ? 'Portal do cidadão'
            : area === 'platform'
              ? 'Administração global da plataforma'
              : 'Secretaria Municipal'
        }
      />
      <Card className="demo-content">
        {general ? (
          <>
            <h2 className="text-section">
              {area === 'citizen'
                ? 'Serviços municipais'
                : area === 'platform'
                  ? 'Gestão da plataforma'
                  : 'Atendimento municipal'}
            </h2>
            <p className="mt-2 mb-6 text-muted-foreground">
              Selecione uma área da navegação para conhecer a estrutura prevista.
            </p>
            <Separator />
            <div className="mt-5 grid gap-4">
              {navigation[area]
                .filter((i) => i.id !== active.id)
                .slice(0, 3)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="flex min-h-11 items-center gap-4 rounded-lg text-left hover:underline"
                    onClick={() => setActive(item)}
                  >
                    <item.icon className="text-primary" />
                    {item.label}
                    <span className="ml-auto text-caption text-muted-foreground">Prévia</span>
                  </button>
                ))}
            </div>
          </>
        ) : (
          <EmptyState
            icon={<Construction />}
            title="Funcionalidade indisponível"
            description="Esta prévia apresenta apenas a navegação."
          />
        )}
      </Card>
      <p className="mt-5 text-body text-muted-foreground">
        Exemplo fictício. Não há conexão com dados reais.
      </p>
    </>
  );
  if (area === 'citizen')
    return (
      <CitizenLayout institution={institution} {...props}>
        {content}
      </CitizenLayout>
    );
  const admin = {
    ...props,
    user: 'Perfil demonstrativo',
    onProfile: () => setActive(profile),
    initialCollapsed: collapsed,
  };
  return area === 'platform' ? (
    <PlatformLayout {...admin}>{content}</PlatformLayout>
  ) : (
    <MunicipalLayout {...admin} institution={institution}>
      {content}
    </MunicipalLayout>
  );
}
export const Public = {
  name: 'PublicLayout',
  render: () => (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route
          path="login"
          element={<Notice title="Entrar" message="A autenticação ainda não está disponível." />}
        />
        <Route
          path="cadastro"
          element={<Notice title="Criar conta" message="O cadastro ainda não está disponível." />}
        />
      </Route>
    </Routes>
  ),
};
export const Citizen = { name: 'CitizenLayout', render: () => <Example area="citizen" /> };
export const Municipal = { name: 'MunicipalLayout', render: () => <Example area="municipal" /> };
export const Platform = { name: 'PlatformLayout', render: () => <Example area="platform" /> };
export const Collapsed = {
  name: 'Sidebar recolhida',
  render: () => <Example area="municipal" collapsed />,
};
function SideExample() {
  const [active, setActive] = useState('resumo');
  return (
    <div style={{ width: 'min(100%,16rem)' }}>
      <Sidebar
        collapsed={false}
        area="municipal"
        active={active}
        onNavigate={(item) => setActive(item.id)}
      />
    </div>
  );
}
export const Expanded = { name: 'Sidebar expandida', render: () => <SideExample /> };
function MenuExample() {
  const [title, setTitle] = useState('Visão geral');
  return (
    <div className="grid gap-6">
      <MobileNavigation area="municipal" onNavigate={(item) => setTitle(item.label)} />
      <PageHeader title={title} description="Demonstração da navegação móvel." />
    </div>
  );
}
export const Mobile = {
  name: 'Navegação mobile',
  globals: { viewport: { value: 'mobile1' } },
  render: () => <MenuExample />,
};
export const Tablet = {
  name: 'Portal em tablet',
  globals: { viewport: { value: 'tablet' } },
  render: Citizen.render,
};
function HeaderExample() {
  const [collapsed, toggle] = useState(false);
  return (
    <div className="admin-shell" data-compact={collapsed}>
      <Sidebar area="municipal" collapsed={collapsed} />
      <AdministrativeHeader
        area="municipal"
        institution={institution}
        collapsed={collapsed}
        toggle={() => toggle(!collapsed)}
      />
    </div>
  );
}
export const AdminHeader = { name: 'Cabeçalho administrativo', render: () => <HeaderExample /> };
export const Header = {
  name: 'PageHeader',
  render: () => (
    <PageHeader
      title="Título da página"
      description="Orientação breve para o conteúdo desta página."
    />
  ),
};
export const Container = {
  name: 'PageContainer',
  render: () => (
    <PageContainer>
      <PageHeader title="Estados de página" />
      <div className="grid gap-6">
        <LoadingState />
        <ErrorState
          title="Conteúdo indisponível"
          message="Não foi possível carregar esta página."
        />
        <EmptyState
          title="Sem informações"
          description="Não há conteúdo para exibir."
          icon={<FolderOpen />}
        />
      </div>
    </PageContainer>
  ),
};
