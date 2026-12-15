import { Leaf, LockKeyhole } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { AccessibilityMenu } from '@/shared/accessibility/AccessibilityMenu';
import { ThemeSwitcher } from '@/shared/theme/ThemeSwitcher';
import { buttonVariants } from '@/shared/ui/primitives/button';
import './layouts.css';

export function SkipLink() {
  return (
    <a className="skip sr-only focus:not-sr-only" href="#conteudo">
      Pular para o conteúdo principal
    </a>
  );
}

export function Brand({ linked = true }: { linked?: boolean }) {
  const identity = (
    <>
      <Leaf className="brand" aria-hidden="true" />
      Gestão de Resíduos
    </>
  );
  return linked ? (
    <Link className="site-brand" to="/">
      {identity}
    </Link>
  ) : (
    <span className="site-brand">{identity}</span>
  );
}

export function Preferences() {
  return (
    <div className="preferences">
      <ThemeSwitcher />
      <AccessibilityMenu />
    </div>
  );
}

export function PageContainer({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { pathname, hash } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) {
      target.focus();
      target.scrollIntoView?.();
    } else if (previous.current !== pathname) main.current?.focus();
    previous.current = pathname;
  }, [pathname, hash]);
  return (
    <main id="conteudo" ref={main} tabIndex={-1} className={wide ? 'page-full' : 'page-inner'}>
      {children}
    </main>
  );
}

export function PageHeader({
  title,
  description,
  eyebrow,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
}) {
  return (
    <div className="page-heading">
      {eyebrow && <p className="overline">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p className="text-muted-foreground">{description}</p>}
    </div>
  );
}

export function RestrictedPage({ title }: { title: string }) {
  return (
    <div className="site-frame">
      <SkipLink />
      <header className="site-bar">
        <div className="site-width">
          <Brand />
        </div>
      </header>
      <PageContainer>
        <div className="notice">
          <LockKeyhole className="symbol" aria-hidden="true" />
          <PageHeader
            title={title}
            description="Acesso bloqueado. A autenticação ainda não está disponível."
          />
          <Link className={buttonVariants()} to="/">
            Voltar ao início
          </Link>
        </div>
      </PageContainer>
    </div>
  );
}
