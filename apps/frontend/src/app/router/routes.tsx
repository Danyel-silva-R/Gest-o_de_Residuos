import { Outlet, type RouteObject } from 'react-router';

import { RestrictedPage } from '@/app/layouts/PageFrame';
import { LoadingState } from '@/shared/ui/feedback/feedback';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { ErrorPage } from '@/app/providers/AppProviders';
import { Home, Notice } from '@/areas/public/pages';

export const routes: RouteObject[] = [
  {
    element: <Outlet />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <LoadingState />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <Home /> },
          ...(import.meta.env.DEV
            ? [
                {
                  path: '/dev/api',
                  lazy: async () => ({
                    Component: (await import('@/areas/dev/ApiDiagnostic')).ApiDiagnostic,
                  }),
                },
                {
                  path: '/dev/design-system',
                  lazy: async () => ({
                    Component: (await import('@/areas/dev/DesignSystem')).DesignSystem,
                  }),
                },
              ]
            : []),
          {
            path: '/login',
            element: <Notice title="Entrar" message="A autenticação ainda não está disponível." />,
          },
          {
            path: '/cadastro',
            element: <Notice title="Criar conta" message="O cadastro ainda não está disponível." />,
          },
          {
            path: '*',
            element: (
              <Notice
                title="Página não encontrada"
                message="Confira o endereço ou volte ao início."
              />
            ),
          },
        ],
      },
      // Apenas avisos públicos. Os layouts internos não são importados pelo roteador.
      { path: '/cidadao', element: <RestrictedPage title="Portal do cidadão" /> },
      { path: '/secretaria/:municipio', element: <RestrictedPage title="Secretaria Municipal" /> },
      { path: '/plataforma', element: <RestrictedPage title="Administração global" /> },
    ],
  },
];
