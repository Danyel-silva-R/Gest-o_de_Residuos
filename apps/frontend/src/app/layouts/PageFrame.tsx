import { Leaf } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';

import { AccessibilityMenu } from '@/shared/accessibility/AccessibilityMenu';
import { ThemeSwitcher } from '@/shared/theme/ThemeSwitcher';

export function PageFrame({
  children,
  restricted = false,
}: {
  children: ReactNode;
  restricted?: boolean;
}) {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current !== pathname) main.current?.focus();
    previous.current = pathname;
  }, [pathname]);
  return (
    <>
      <a className="skip sr-only focus:not-sr-only" href="#conteudo">
        Pular para o conteúdo principal
      </a>
      <header className="border-b border-line bg-surface">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-4">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-3 text-card font-semibold tracking-tight"
          >
            <Leaf className="brand" aria-hidden="true" /> Gestão de Resíduos
          </Link>
          {!restricted && (
            <div className="tools flex flex-wrap items-center gap-3">
              <ThemeSwitcher />
              <AccessibilityMenu />
            </div>
          )}
        </div>
      </header>
      <main id="conteudo" ref={main} tabIndex={-1} className="wrap py-10">
        {children}
      </main>
    </>
  );
}

export function RestrictedPage({ title }: { title: string }) {
  return (
    <PageFrame restricted>
      <h1 className="text-title font-semibold">{title}</h1>
      <p className="mt-4">Acesso bloqueado. A autenticação ainda não está disponível.</p>
      <Link to="/" className="mt-6 inline-block font-medium text-primary underline">
        Voltar ao início
      </Link>
    </PageFrame>
  );
}
