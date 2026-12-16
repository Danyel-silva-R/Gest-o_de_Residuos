# 04 · Guia de desenvolvimento

Use Node 22.21.0 para reproduzir o ambiente verificado. Comece na raiz do repositório e execute os scripts dentro do pacote.

```sh
cd apps/frontend
npm ci
npm run dev
```

Na cópia onde as dependências já estão instaladas, basta npm run dev. Abra a URL local indicada pelo Vite. A página inicial, login e cadastro funcionam sem servidor NestJS. Verifique o aviso de bloqueio em /cidadao, /secretaria/tucurui e /plataforma, inclusive em recarga direta.

## Ambiente

VITE_ENABLE_MOCKS controla a [simulação local](21_MOCK_SERVICE_WORKER.md) em /dev/api e começa em false. Reserve as portas 5191, 5192, 5193 e 6006 para Playwright. A origem é definida por VITE_API_BASE_URL. A ausência usa http://localhost:3001. Para mudar, crie .env.local neste pacote seguindo .env.example e reinicie o Vite. Use apenas origem HTTP(S), sem caminho de API, consulta, fragmento ou credenciais. Valor inválido exibe a tela de falha. Variáveis expostas pelo Vite são públicas. Não copie configurações privadas do servidor.

## Rotina npm

| Script após npm run | Efeito |
|---|---|
| dev | Servidor de desenvolvimento |
| typecheck | TypeScript sem emissão |
| lint | ESLint do pacote |
| format | Reescreve arquivos formatáveis |
| format:check | Verifica formatação sem reescrever |
| test | Suíte Vitest em execução única |
| test:coverage | Mesma suíte com relatório V8 no terminal e em coverage/index.html |
| build | Verifica tipos e gera dist |
| evidence | Geração explícita de capturas documentais. Use npm run evidence -- secretaria.spec.ts para limitar à etapa 09.1 |
| test:e2e | Playwright em Chromium após build. Exercita aplicação e catálogo. Veja [validação da biblioteca](14_COMPONENT_VALIDATION.md) |
| storybook | Inicia o catálogo em 127.0.0.1 na porta 6006 |
| build-storybook | Gera o catálogo em storybook-static |
| preview | Serve localmente o build já gerado |

Para hospedagem com histórico do navegador, configurar fallback para index.html nas rotas da aplicação preservando arquivos estáticos e caminhos de API. A página desconhecida é tratada pelo cliente. O status do documento HTML pode continuar 200.

Para atualizar dependências, revise o diff do manifesto e do lockfile juntos. Se a resolução inicial do npm 10 falhar com edgesOut, o comando usado nesta etapa foi `npx --yes npm@11.21.3 install`. Não foi necessário alterar o npm global.

## Capturas e regressão

Desde a etapa 09.1 os testes comuns não geram nem atualizam imagens em docs/frontend/evidence. Essa orientação substitui os procedimentos de captura descritos nos relatórios históricos. Consulte a [validação administrativa](40_SECRETARIAT_UI_VALIDATION.md) para reprodução por suíte.
