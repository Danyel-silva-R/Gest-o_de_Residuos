# 03 · Estrutura do pacote

Todos os caminhos abaixo são relativos a apps/frontend.

| Arquivos | Responsabilidade |
|---|---|
| index.html, src/main.tsx | Documento pt-BR, raiz e inicialização |
| src/shared/api e src/shared/query | Transporte, saúde e políticas de cache |
| src/areas/secretaria e stories/secretaria | Telas administrativas e composição isolada com fixtures no catálogo |
| src/shared/requests e src/shared/ui/data-display | Situações comuns, coleções e tabela configurável |
| tests/browser/evidence.ts e preserve.ts | Geração explícita de imagens e verificação de integridade |
| src/mocks | Simulações para desenvolvimento e testes |
| src/areas/dev/ApiDiagnostic.tsx e HealthPanel.tsx | Consulta e apresentação do diagnóstico |
| src/app/providers/AppProviders.tsx | Composição de provedores e tratamento de falhas |
| src/app/router/routes.tsx | Definições usadas pelo navegador e pelos testes |
| src/app/layouts/PageFrame.tsx | Cabeçalho, link de salto, foco e aviso comum de bloqueio |
| src/app/layouts/{Public,Citizen,Municipal,Platform}Layout.tsx | Quatro limites independentes de navegação |
| src/app/layouts/AdministrativeShell.tsx e Identity.tsx | Estrutura comum, identidade, perfil e navegação responsiva |
| src/app/layouts/navigation.ts, publicLinks.ts e layouts.css | Itens planejados, links públicos e apresentação |
| src/areas/public/pages.tsx e CityScene.tsx | Apresentação pública, ilustração e mensagens |
| src/app/layouts/AuthLayout.tsx e auth.css | Composição e responsividade das telas de acesso |
| src/areas/auth | AuthForm, conteúdo e validações locais |
| stories/Auth.stories.tsx | Demonstrações de acesso sem integração |
| stories/Layouts.stories.tsx | Prévia de layouts isolada da aplicação |
| tests/layouts.test.tsx e tests/browser/layouts.spec.ts | Navegação, foco, layouts, axe e regressão |
| src/shared/config/environment.ts, src/vite-env.d.ts, .env.example | Origem pública validada e tipos |
| components.json, src/shared/lib/utils.ts | Mapeamento shadcn/ui e cn |
| src/shared/ui | Primitivas, campos, navegação, apresentações, sobreposições e feedback |
| .storybook, stories | Configuração e exemplos exclusivos do catálogo |
| tests/components.test.tsx e tests/browser/components.spec.ts | Interação, acessibilidade e regressão visual |
| src/shared/theme | Entrada CSS, [tokens](07_DESIGN_TOKENS.md), paletas, preferências, ThemeProvider e ThemeSwitcher |
| src/shared/accessibility | AccessibilityProvider e AccessibilityMenu |
| src/areas/dev | DesignSystem e gallery.css, exclusivos do desenvolvimento |
| playwright.config.ts, tests/browser/visual.spec.ts | Servidores de desenvolvimento e preview, Chromium, axe e capturas |
| tests/preferences.test.tsx | Testes de dispositivos, persistência e controles |
| tests/setup.ts, tests/app.test.tsx | Limpeza, asserções DOM e testes de integração de interface |
| tsconfig.json, vite.config.ts | Tipos, alias, plugins, jsdom e cobertura |
| eslint.config.js, .prettierrc.json, .prettierignore | Qualidade e formatação |
| package.json, package-lock.json, .gitignore | Scripts, versões e exclusões locais |
| README.md, AGENTS.md | Uso e instruções locais |

A estrutura acompanha o uso. src/areas/citizen contém os modelos e componentes do cidadão. stories/citizen concentra fixtures e navegação em memória. stories/Citizen.stories.tsx registra os exemplos. Reservar features para capacidades de negócio e shared para recursos compartilhados, como api, hooks e types. Criar public e src/assets apenas com ativos reais. Dependências, dist e coverage são locais e ignorados.
