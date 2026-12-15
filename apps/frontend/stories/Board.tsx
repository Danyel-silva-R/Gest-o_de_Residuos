import { Layers } from 'lucide-react';
import type { ReactNode } from 'react';

export function Board({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="board stack">
      <header className="mb-2">
        <p className="cap flex items-center gap-2">
          <Layers aria-hidden="true" /> Gestão de Resíduos · Biblioteca
        </p>
        <h1 className="mt-3 text-title">{title}</h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </header>
      {children}
    </main>
  );
}
export function Sample({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="examples">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
