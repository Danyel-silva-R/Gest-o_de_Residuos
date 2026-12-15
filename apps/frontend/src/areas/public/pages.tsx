import { Link } from 'react-router';

export function Home() {
  return (
    <>
      <h1 className="text-title font-semibold tracking-tight">Portal público</h1>
      <p className="mt-3 text-muted-foreground">
        O acesso e o cadastro ainda estão em desenvolvimento.
      </p>
      <nav
        aria-label="Acesso ao portal"
        className="mt-8 max-w-2xl divide-y divide-line rounded-xl border border-line bg-surface"
      >
        {[
          { label: 'Entrar', to: '/login' },
          { label: 'Criar conta', to: '/cadastro' },
        ].map(({ label, to }) => (
          <Link
            key={label}
            to={to}
            className="flex items-center justify-between rounded-lg px-5 py-4 font-semibold text-primary hover:underline"
          >
            {label}
            <span aria-hidden="true">→</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

export function Notice({ title, message }: { title: string; message: string }) {
  return (
    <>
      <h1 className="text-title font-semibold">{title}</h1>
      <p className="mt-4">{message}</p>
      <Link className="mt-6 inline-block font-medium text-primary underline" to="/">
        Voltar ao início
      </Link>
    </>
  );
}
