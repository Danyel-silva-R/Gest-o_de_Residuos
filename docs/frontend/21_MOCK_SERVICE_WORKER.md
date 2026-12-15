# 21 · Mock Service Worker

MSW 2.15.0 é dependência de desenvolvimento registrada no lockfile. Permite testar o Fetch real com respostas determinísticas e sem dados pessoais. Execute npm run dev em apps/frontend com VITE_ENABLE_MOCKS=true em .env.local. Abra /dev/api em localhost ou em contexto seguro. A faixa de desenvolvimento e o painel indicam a simulação.

## Cenários

Abra a URL completa ou recarregue a página ao trocar o cenário. O worker seleciona o handler na inicialização. A query da página não é enviada para /health.

| Caminho | Resultado simulado |
|---|---|
| /dev/api | ok, 420 segundos |
| /dev/api?scenario=slow | 3,5 segundos para testar o cancelamento |
| /dev/api?scenario=timeout | 12 segundos, acima do limite do cliente |
| /dev/api?scenario=network | Falha de conexão |
| /dev/api?scenario=http | HTTP 503 |
| /dev/api?scenario=malformed | JSON truncado |
| /dev/api?scenario=invalid | uptime incompatível |
| /dev/api?scenario=empty | HTTP 204 sem corpo |

O Vite serve /mockServiceWorker.js diretamente do pacote apenas no servidor de desenvolvimento. Não há cópia em public. O início do roteador aguarda setupWorker e start. A simulação intercepta apenas GET /health na origem configurada. Outros recursos seguem para a rede. Uma falha de inicialização impede a abertura do diagnóstico. O build remove a importação de desenvolvimento e a página, inclusive com a flag true.

## Voltar ao servidor

Defina VITE_ENABLE_MOCKS=false, reinicie o Vite e recarregue a aplicação. Em desenvolvimento a aplicação verifica o escopo raiz da própria origem e só cancela o registro quando todos os workers associados usam exatamente /mockServiceWorker.js. Um registro diferente é preservado e impede a ativação no mesmo escopo. Feche as abas antigas antes de comparar resultados. Para remoção manual use Application → Service Workers no navegador, confira origem, escopo e script exatos e escolha Unregister somente nesse registro. Evite compartilhar a origem de desenvolvimento com produção.

## Testes e catálogo

Em tests/api.test.ts, setupServer intercepta no Node. Requisições sem handler são registradas e fazem o teste falhar. resetHandlers limpa substituições após cada caso e close encerra a suíte. O Playwright inicia o modo simulado na porta 5193. O Storybook usa o componente de apresentação com dados locais e ações de demonstração, sem consultar o servidor.
