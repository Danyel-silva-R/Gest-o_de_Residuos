import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';

import { environment } from '@/shared/config/environment';
import { AppProviders, ErrorPage } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import '@/shared/theme/base.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento raiz ausente.');
const app = createRoot(root);
async function bootstrap() {
  const { mocked } = environment();
  if (import.meta.env.DEV) {
    const { prepareSimulation } = await import('@/mocks/browser');
    await prepareSimulation(mocked);
  }
  const router = createBrowserRouter(routes);
  app.render(
    <StrictMode>
      {import.meta.env.DEV && mocked && (
        <aside
          aria-label="Ambiente de desenvolvimento"
          className="bg-secondary py-1 text-center text-sm font-semibold"
        >
          Desenvolvimento · API simulada com MSW
        </aside>
      )}
      <AppProviders router={router} />
    </StrictMode>,
  );
}
void bootstrap().catch(() => app.render(<ErrorPage />));
