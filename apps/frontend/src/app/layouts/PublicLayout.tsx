import { ArrowUp, Menu, X } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { IconButton, buttonVariants } from '@/shared/ui/primitives/button';
import { Brand, PageContainer, Preferences, SkipLink } from './PageFrame';
import { publicLinks } from './publicLinks';

function PublicHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();
  return (
    <header
      className="site-bar"
      id="topo"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="site-width public-top">
        <Brand />
        <IconButton
          ref={toggle}
          className="public-toggle"
          variant="outline"
          label={open ? 'Fechar navegação' : 'Abrir navegação'}
          aria-controls="public-links"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </IconButton>
        <nav id="public-links" aria-label="Acesso ao portal" data-open={open}>
          {publicLinks.map(({ label, to, kind }) => (
            <Link
              key={to}
              to={to}
              className={kind === 'register' ? buttonVariants() : kind}
              aria-current={to === pathname + hash ? 'page' : undefined}
              onClick={() => {
                setOpen(false);
                if (to === '/' && pathname === '/') document.getElementById('conteudo')?.focus();
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Preferences />
      </div>
    </header>
  );
}
function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="site-width">
        <Brand />
        <span>Serviços municipais de limpeza urbana</span>
        <a href="#topo" className="text-link">
          Voltar ao topo <ArrowUp aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
export function PublicLayout({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="site-frame">
      <SkipLink />
      <PublicHeader />
      <PageContainer wide={pathname === '/'}>{children ?? <Outlet />}</PageContainer>
      <PublicFooter />
    </div>
  );
}
