import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';

import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import '@/shared/theme/base.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento raiz ausente.');
const router = createBrowserRouter(routes);
createRoot(root).render(
  <StrictMode>
    <AppProviders router={router} />
  </StrictMode>,
);
