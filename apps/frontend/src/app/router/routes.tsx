import { AuthLayout } from '@/app/layouts/AuthLayout';
import { AuthForm } from '@/areas/auth/AuthForm';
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
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <AuthForm key="login" screen="login" /> },
          { path: '/cadastro', element: <AuthForm key="signup" screen="signup" /> },
          { path: '/recuperar-senha', element: <AuthForm key="recovery" screen="recovery" /> },
          { path: '/redefinir-senha', element: <AuthForm key="reset" screen="reset" /> },
        ],
      },
      // Apenas avisos públicos. Os layouts internos não são importados pelo roteador.
      { path: '/cidadao', element: <RestrictedPage title="Portal do cidadão" /> },
      { path: '/secretaria/:municipio', element: <RestrictedPage title="Secretaria Municipal" /> },
      { path: '/plataforma', element: <RestrictedPage title="Administração global" /> },
    ],
  },
];
