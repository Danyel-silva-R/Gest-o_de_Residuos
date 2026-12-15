import { environment } from '@/shared/config/environment';
import { QueryClientProvider } from '@tanstack/react-query';
import { Component, type ComponentProps, type ReactNode, useState } from 'react';
import { RouterProvider } from 'react-router';

import { AccessibilityProvider } from '@/shared/accessibility/AccessibilityProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import { createQueryClient } from '@/shared/query/query-client';

export function ErrorPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-page font-semibold">Não foi possível carregar a página</h1>
      <p className="mt-4">Tente novamente em alguns instantes.</p>
      <a className="mt-6 inline-block text-primary underline" href="/">
        Voltar ao início
      </a>
    </main>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <ErrorPage /> : this.props.children;
  }
}

function Providers({ router }: ComponentProps<typeof RouterProvider>) {
  const [client] = useState(createQueryClient);
  environment();
  return (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

export function AppProviders(props: ComponentProps<typeof RouterProvider>) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AccessibilityProvider>
          <Providers {...props} />
        </AccessibilityProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
