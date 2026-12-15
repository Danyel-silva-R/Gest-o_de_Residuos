import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { type Institution, OrganizationIdentity } from './Identity';
import { Brand, PageContainer, Preferences, SkipLink } from './PageFrame';
import { type Destination, navigation } from './navigation';

export function CitizenLayout({
  institution,
  children,
  active = 'inicio',
  onNavigate,
}: {
  institution?: Institution;
  children?: ReactNode;
  active?: string;
  onNavigate?: (item: Destination) => void;
}) {
  return (
    <div className="site-frame citizen">
      <SkipLink />
      <header className="site-bar">
        <div className="site-width citizen-bar">
          <Brand linked={false} />
          <OrganizationIdentity institution={institution} />
          <Preferences />
        </div>
      </header>
      <nav className="citizen-nav" aria-label="Navegação do cidadão">
        <div className="site-width">
          {navigation.citizen.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                aria-current={active === item.id ? 'page' : undefined}
                disabled={!onNavigate}
                onClick={() => onNavigate?.(item)}
              >
                <Icon aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
      <PageContainer>{children ?? <Outlet />}</PageContainer>
    </div>
  );
}
