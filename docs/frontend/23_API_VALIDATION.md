# 23 · Validação da infraestrutura HTTP

## Escopo e reprodução

Em 15/12/2026, no Windows, use apps/frontend com Node 22.21.0 e dependências do lockfile. Libere 5191 para desenvolvimento sem MSW, 5192 para preview, 5193 para simulação e 6006 para Storybook. Execute os comandos abaixo em ordem. Para repetir a verificação de isolamento, configure VITE_ENABLE_MOCKS=true exclusivamente no processo de build. Para executar apenas os novos testes, use npm run test -- api.test.ts e npm run test:e2e -- api.spec.ts depois do build.

| Comando npm run | Resultado |
|---|---|
| typecheck, lint e format:check | Aprovados |
| test | 59 de 59, incluindo os 37 anteriores |
| test:coverage | 76,63% das instruções, 71,96% das ramificações, 79,51% das funções e 77,15% das linhas |
| build | Aprovado com VITE_ENABLE_MOCKS=true |
| test:e2e | 29 de 29 em Chromium, incluindo os 24 anteriores |
| build-storybook | Aprovado com 55 stories, incluindo as 51 anteriores |

A cobertura acima é exclusiva do Vitest. O fluxo da página e o worker no navegador são exercitados no Playwright. A cobertura percentual diminuiu em relação à etapa 05. O artefato dist foi inspecionado para identificar o arquivo do worker e marcadores do MSW, da faixa e do diagnóstico no JavaScript. No preview, /dev/api mostra página não encontrada. Não houve registro de worker. As três áreas restritas permaneceram bloqueadas no preview e no ambiente simulado.

A primeira verificação encontrou duas regras de lint, uma regressão na montagem isolada do provedor com configuração inválida e a faixa de simulação fora de uma região semântica. As correções preservaram os testes anteriores. O axe não detectou violações na página de sucesso em Chromium. Essa verificação não é uma certificação de acessibilidade.

O teste de teclado agora espera a montagem do conteúdo principal antes do primeiro Tab. Todas as verificações de foco permanecem ativas. A suíte antiga regrava duas imagens de documentação da etapa 04. As originais foram recuperadas com verificação de hash. O Storybook avisou sobre arquivos acima de 500 kB após minificação. O JavaScript da aplicação tem 398,68 kB e 127,41 kB com gzip.

Os 20 critérios foram atendidos no escopo do frontend e da simulação. O critério 12 foi verificado pelo contrato no código e pela consulta simulada. A verificação contra o servidor continua pendente.

## Integração real pendente

A tentativa de GET http://localhost:3001/health retornou ECONNREFUSED. O pacote do servidor estava sem node_modules. Nenhum servidor NestJS foi instalado ou iniciado. Não houve resposta real nem validação de CORS. Quando o servidor estiver disponível, desative a simulação, confirme a ausência da faixa, abra /dev/api e confira na rede a origem, o HTTP 200, status ok e uptime inteiro não negativo. O teste do processo não mede disponibilidade do banco.

## Evidências simuladas com MSW

Todas as imagens usam o handler local. Os 420 segundos são um valor fixo. A captura do portal evidencia a sinalização persistente fora da página de diagnóstico.

| Estado | Captura |
|---|---|
| Sucesso | [Consulta simulada](evidence/step-06/msw-sucesso.png) |
| Carregamento | [Espera com cancelamento](evidence/step-06/msw-carregamento.png) |
| Conexão | [Falha de rede](evidence/step-06/msw-network.png) |
| HTTP | [Serviço indisponível](evidence/step-06/msw-http.png) |
| Validação | [Resposta incompatível](evidence/step-06/msw-invalid.png) |
| Simulação | [Faixa no portal](evidence/step-06/msw-modo.png) |
| Tema | [Escuro](evidence/step-06/msw-escuro.png) |
| Celular | [390 px](evidence/step-06/msw-mobile.png) |
