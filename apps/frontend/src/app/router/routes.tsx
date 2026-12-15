import { Outlet, type RouteObject } from 'react-router';

import { PublicLayout } from '@/app/layouts/PublicLayout';
import { ErrorPage } from '@/app/providers/AppProviders';
import { Home, Notice } from '@/areas/public/pages';

export const routes: RouteObject[] = [
  {
    element: <Outlet />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <p role="status">Carregando…</p>,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <Home /> },
          ...(import.meta.env.DEV
            ? [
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
      // Apenas avisos públicos de bloqueio. Nenhuma rota interna é montada.
      {
        path: '/cidadao',
        lazy: async () => ({
          Component: (await import('@/app/layouts/CitizenLayout')).CitizenLayout,
        }),
      },
      {
        path: '/secretaria/:municipio',
        lazy: async () => ({
          Component: (await import('@/app/layouts/MunicipalLayout')).MunicipalLayout,
        }),
      },
      {
        path: '/plataforma',
        lazy: async () => ({
          Component: (await import('@/app/layouts/PlatformLayout')).PlatformLayout,
        }),
      },
    ],
  },
];
