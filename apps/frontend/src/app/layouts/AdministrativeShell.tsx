import { Globe2, Landmark, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Outlet } from 'react-router';
import { Separator } from '@/shared/ui/data-display/display';
import { Breadcrumb } from '@/shared/ui/navigation/navigation';
import { Sheet, Tooltip } from '@/shared/ui/overlays/overlays';
import { IconButton } from '@/shared/ui/primitives/button';
import { type Institution, OrganizationIdentity, UserMenu } from './Identity';
import { PageContainer, Preferences, SkipLink } from './PageFrame';
import { type Destination, navigation } from './navigation';

type Area = 'municipal' | 'platform';
export type ShellProps = {
  children?: ReactNode;
  active?: string;
  onNavigate?: (item: Destination) => void;
  initialCollapsed?: boolean;
  user?: string;
  onProfile?: () => void;
};
type Shell = ShellProps & { area: Area; institution?: Institution };

function Links({
  area,
  active,
  onNavigate,
  collapsed = false,
}: { area: Area; collapsed?: boolean } & Pick<ShellProps, 'active' | 'onNavigate'>) {
  const items = navigation[area];
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <nav
      className="side-links"
      aria-label={area === 'platform' ? 'Navegação global' : 'Navegação municipal'}
    >
      {groups.map((group, index) => (
        <div key={group}>
          {index > 0 && <Separator />}
          <p className={collapsed ? 'sr-only' : 'side-group'}>{group}</p>
          {items
            .filter((item) => item.group === group)
            .map((item) => {
              const Icon = item.icon;
              const trigger = (
                <button
                  type="button"
                  className="side-item"
                  aria-current={active === item.id ? 'page' : undefined}
                  disabled={!onNavigate}
                  onClick={() => onNavigate?.(item)}
                >
                  <Icon aria-hidden="true" />
                  <span className={collapsed ? 'sr-only' : undefined}>{item.label}</span>
                </button>
              );
              return collapsed ? (
                <Tooltip key={item.id} trigger={trigger} text={item.label} />
              ) : (
                <div key={item.id}>{trigger}</div>
              );
            })}
        </div>
      ))}
    </nav>
  );
}
export function Sidebar({ area, collapsed, active, onNavigate }: Shell & { collapsed: boolean }) {
  const global = area === 'platform';
  const Icon = global ? Globe2 : Landmark;
  return (
    <aside
      id="sidebar"
      aria-label={global ? 'Plataforma' : 'Secretaria Municipal'}
      className="sidebar"
      data-collapsed={collapsed}
    >
      <div className="side-brand">
        <Icon aria-hidden="true" />
        <div className={collapsed ? 'sr-only' : undefined}>
          <strong>Gestão de Resíduos</strong>
          <small>{global ? 'Plataforma' : 'Secretaria Municipal'}</small>
        </div>
      </div>
      <Links {...{ area, collapsed, active, onNavigate }} />
      <div className="side-foot">
        <span className={collapsed ? 'sr-only' : undefined}>
          {global ? 'Administração global' : 'Gestão municipal'}
        </span>
        <Icon aria-hidden="true" />
      </div>
    </aside>
  );
}

export function MobileNavigation({ area, active, onNavigate }: Shell) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title={area === 'platform' ? 'Administração global' : 'Secretaria Municipal'}
      description="Navegação do ambiente"
      trigger={
        <IconButton className="mobile-trigger" variant="outline" label="Abrir navegação">
          <Menu />
        </IconButton>
      }
    >
      <Links
        area={area}
        active={active}
        onNavigate={
          onNavigate
            ? (item) => {
                setOpen(false);
                onNavigate(item);
              }
            : undefined
        }
      />
    </Sheet>
  );
}
export function AdministrativeHeader({
  area,
  institution,
  active,
  onNavigate,
  collapsed,
  toggle,
  user,
  onProfile,
}: Shell & { collapsed: boolean; toggle: () => void }) {
  const item = navigation[area].find((entry) => entry.id === active);
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <header className="admin-header">
      <div className="crumbs">
        <IconButton
          className="desktop-trigger"
          variant="ghost"
          label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          aria-controls="sidebar"
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          <Toggle />
        </IconButton>
        <MobileNavigation {...{ area, active, onNavigate }} />
        <Breadcrumb
          items={[
            { label: active === 'perfil' ? 'Conta' : (item?.group ?? 'Navegação') },
            { label: active === 'perfil' ? 'Perfil' : (item?.label ?? 'Visão geral') },
          ]}
        />
      </div>
      <OrganizationIdentity institution={institution} global={area === 'platform'} />
      <div className="admin-tools">
        <Preferences />
        <UserMenu name={user} onProfile={onProfile} />
      </div>
    </header>
  );
}
export function AdministrativeShell({
  children,
  initialCollapsed = false,
  active = 'resumo',
  ...props
}: Shell) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  return (
    <div className="admin-shell" data-area={props.area} data-compact={collapsed}>
      <SkipLink />
      <Sidebar {...props} active={active} collapsed={collapsed} />
      <div className="admin-work">
        <AdministrativeHeader
          {...props}
          active={active}
          collapsed={collapsed}
          toggle={() => setCollapsed((old) => !old)}
        />
        <PageContainer>{children ?? <Outlet />}</PageContainer>
      </div>
    </div>
  );
}
