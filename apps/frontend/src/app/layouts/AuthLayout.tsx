import { ArrowLeft } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router';
import { CityScene } from '@/areas/public/CityScene';
import { Brand, Preferences, SkipLink } from './PageFrame';
import './auth.css';

export function AuthLayout({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  useEffect(() => {
    if (navigation !== 'POP' || previous.current !== pathname) main.current?.focus();
    previous.current = pathname;
  }, [navigation, pathname]);
  return (
    <div className="site-frame auth-shell">
      <SkipLink />
      <header className="site-bar">
        <div className="site-width">
          <Brand />
          <Preferences />
        </div>
      </header>
      <main ref={main} tabIndex={-1} id="conteudo" className="auth-main">
        <Link className="text-link" to="/">
          <ArrowLeft size={18} aria-hidden />
          Voltar ao início
        </Link>
        <div className="auth-panel">
          <div className="auth-intro">
            <p className="overline">Portal do cidadão</p>
            <p className="auth-title">Gestão de Resíduos</p>
            <p>
              Consulte orientações sobre a coleta de resíduos e os serviços de limpeza urbana do seu
              município.
            </p>
            <CityScene />
          </div>
          <div className="auth-content">{children ?? <Outlet />}</div>
        </div>
      </main>
    </div>
  );
}
