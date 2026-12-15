# 02 · Tecnologias

Versões diretas resolvidas em apps/frontend/package-lock.json após a etapa 04. As faixas aceitas estão em package.json. Ambiente verificado com Node 22.21.0 e npm 10.9.4. A resolução inicial usou npm 11.21.3 temporário.

| Pacote | Versão | Grupo |
|---|---|---|
| @fontsource-variable/inter | 5.3.2 | Aplicação |
| lucide-react | 1.91.0 | Aplicação |
| @axe-core/playwright | 4.14.1 | Desenvolvimento |
| @playwright/test | 1.66.0 | Desenvolvimento |
| radix-ui | 1.8.4 | Aplicação |
| class-variance-authority | 0.7.1 | Aplicação |
| clsx | 2.1.1 | Aplicação |
| tailwind-merge | 3.7.3 | Aplicação |
| storybook | 10.6.10 | Desenvolvimento |
| @storybook/react-vite | 10.6.10 | Desenvolvimento |
| @storybook/addon-docs | 10.6.10 | Desenvolvimento |
| @storybook/addon-a11y | 10.6.10 | Desenvolvimento |
| @tanstack/react-query | 5.108.7 | Aplicação |
| react | 19.3.1 | Aplicação |
| react-dom | 19.3.1 | Aplicação |
| react-router | 7.18.7 | Aplicação |
| @eslint/js | 10.0.1 | Desenvolvimento |
| @tailwindcss/vite | 4.3.5 | Desenvolvimento |
| @testing-library/dom | 10.4.2 | Desenvolvimento |
| @testing-library/jest-dom | 6.9.1 | Desenvolvimento |
| @testing-library/react | 16.3.3 | Desenvolvimento |
| @testing-library/user-event | 14.6.15 | Desenvolvimento |
| @types/node | 22.20.8 | Desenvolvimento |
| @types/react | 19.3.4 | Desenvolvimento |
| @types/react-dom | 19.3.0 | Desenvolvimento |
| @vitejs/plugin-react | 5.2.0 | Desenvolvimento |
| @vitest/coverage-v8 | 4.1.12 | Desenvolvimento |
| axe-core | 4.14.1 | Desenvolvimento |
| eslint | 10.17.0 | Desenvolvimento |
| eslint-plugin-react-hooks | 7.1.1 | Desenvolvimento |
| jsdom | 27.4.0 | Desenvolvimento |
| prettier | 3.10.3 | Desenvolvimento |
| tailwindcss | 4.3.5 | Desenvolvimento |
| typescript | 5.9.3 | Desenvolvimento |
| typescript-eslint | 8.76.0 | Desenvolvimento |
| vite | 7.3.8 | Desenvolvimento |
| vitest | 4.1.12 | Desenvolvimento |

React Router concentra rotas e limites de erro. TanStack Query fornece o cliente compartilhado. TypeScript estrito e Vite usam o mesmo alias. Tailwind 4 entra pelo plugin do Vite e pela importação CSS. Não se utilizam diretivas de configuração do Tailwind 3.

Vitest e jsdom executam os testes de interação da Testing Library. axe-core cobre seis regras estruturais no portal. ESLint 10 aplica regras de TypeScript, hooks e imports. Prettier segue o padrão de LF, aspas simples e largura 100 observado no back-end.

**Adiados até uso real** — TanStack Table, React Hook Form, Zod e Recharts nas funcionalidades respectivas. MSW 2.15.0 fornece simulação em desenvolvimento e testes. A suíte Playwright usa Chromium e axe. A fonte Inter é local.
