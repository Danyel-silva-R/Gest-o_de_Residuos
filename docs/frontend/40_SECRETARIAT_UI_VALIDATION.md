# 40 · Validação da análise municipal

## Execução de 15/12/2026

Windows, Chromium headless e frontend na branch feat/frontend, base f6fdeb48. A execução inicial aprovou 86 testes Vitest e 48 Playwright. O repositório estava limpo antes da execução. A análise de src/main.ts, src/app.module.ts e src/health.module.ts em apps/backend não encontrou operações novas. O servidor permaneceu intacto.

| Comando npm run | Resultado |
|---|---|
| typecheck, lint e format:check | Aprovados |
| test e test:coverage | 106 de 106, incluindo 20 novos |
| build | Aprovado |
| build-storybook | 119 stories, 23 em Secretaria e 96 anteriores |
| evidence -- secretaria.spec.ts | 14 testes aprovados e 30 imagens da etapa |
| test:e2e | 62 de 62, incluindo os 48 anteriores |

| Cobertura Vitest | Etapa 08.1 | Etapa 09.1 | Referência |
|---|---|---|---|
| Instruções | 85,42% | 88,12% | 85% |
| Ramificações | 80,27% | 84,52% | 80% |
| Funções | 88,25% | 90,06% | 85% |
| Linhas | 85,98% | 88,88% | 85% |

As quatro referências foram superadas. Nenhum arquivo foi excluído para alterar os resultados. O JavaScript da aplicação mediu 407,04 kB e 130,05 kB com gzip. O build do Storybook emitiu um aviso de arquivos maiores que 500 kB após minificação.

## Reproduzir e preservar as evidências

No diretório apps/frontend, use as dependências do lockfile. Reserve 5191, 5192, 5193 e 6006 para os servidores locais. Após npm run build, npm run test:e2e verifica a aplicação em desenvolvimento, o preview e o catálogo. A opção updateSnapshots permanece em none.

- npm run evidence -- secretaria.spec.ts escreve somente as capturas documentais da Secretaria. Para outra etapa, informe o arquivo de teste correspondente. Sem filtro, npm run evidence executa a suíte inteira em modo de geração e pode substituir imagens de todas as etapas.
- tests/browser/evidence.ts centraliza as capturas. A escrita depende do evento npm evidence. Em execução comum tests/browser/preserve.ts compara os nomes, datas de modificação e conteúdo das evidências antes e após os testes. Uma alteração produz erro.
- As referências de comparação continuam nas pastas de snapshots dos testes. A saída temporária do Playwright fica em test-results. A geração de evidências não habilita atualização de referências.
- Na execução inicial, a suíte anterior alterou as duas imagens catalogo da etapa 04 e as versões desktop e mobile da redefinição de senha da etapa 07.1. As quatro foram recuperadas da base depois da verificação dos hashes. A execução normal final manteve as 119 imagens PNG com conteúdo e datas idênticos. Nenhuma referência de regressão mudou. O SHA-256 agregado das 119 imagens, com caminhos e datas, foi 6f6886fdd93ade32f5fc458c7a2a4a3beb81f51c8f71dfd7686b4e1466bafa25 nas duas medições.

## Comportamentos e limites

O Vitest cobre indicadores fornecidos, ordenação da amostra, filtros, paginação, estados de coleção, situações desconhecidas, ações ausentes, histórico e operações complementares. Verifica a interrupção, bloqueio de clique duplo, justificativa, conflito, tentativa após falha e retorno de foco. O fluxo de análise monitora fetch e Storage. O navegador também verifica a URL e o tráfego no fluxo de confirmação. Nenhuma operação de negócio é executada.

O Playwright exercitou nove telas com 320, 390, 768, 1024, 1440 e 1920 px e escalas de 100% e 200%. As 108 combinações preservaram a largura do documento. A tabela pode exigir rolagem dentro da região identificada. Os controles de data nativos seguem a configuração do navegador. A visão geral foi verificada também em tema escuro e alto contraste claro e escuro. A navegação móvel e os diálogos foram exercitados com o layout compartilhado.

O axe examinou 18 combinações de tela e escala, três temas adicionais e seis estados de diálogo. As 27 verificações não registraram violações nem resultados inconclusivos. O escopo é a story ou o diálogo aberto. Inicialmente, a posição opcional deixava um cabeçalho de linha vazio. O protocolo passou a identificar a linha. O seletor do teste de ordem também foi limitado à tabela dentro do conteúdo principal para não ler uma tabela interna do Storybook. Ainda são necessárias avaliações com leitores de tela, dispositivos físicos e outros navegadores. Não há certificação de conformidade.

Em desenvolvimento e preview as três áreas privadas continuam bloqueadas. Os caminhos filhos testados retornam página não encontrada. A verificação de arquivos e textos exclusivos no JavaScript de dist não encontrou as fixtures. A simulação está no catálogo separado. A execução não valida autorização real, concorrência entre operações ou isolamento de servidor.

## Evidências da demonstração

As imagens registram dados fictícios do Storybook. Nenhuma retrata o atendimento de um cidadão real.

| Tela | Desktop | Celular |
|---|---|---|
| Visão geral | [1440 px](evidence/step-09-1/demo-visao-geral-1440.png) | [390 px](evidence/step-09-1/demo-visao-geral-390.png) |
| Solicitações | [1440 px](evidence/step-09-1/demo-solicitacoes-1440.png) | [390 px](evidence/step-09-1/demo-solicitacoes-390.png) |
| Detalhes | [1440 px](evidence/step-09-1/demo-detalhes-1440.png) | [390 px](evidence/step-09-1/demo-detalhes-390.png) |
| Fila | [1440 px](evidence/step-09-1/demo-fila-1440.png) | [390 px](evidence/step-09-1/demo-fila-390.png) |
| Em atendimento | [1440 px](evidence/step-09-1/demo-atendimentos-1440.png) | [390 px](evidence/step-09-1/demo-atendimentos-390.png) |
| Prorrogações | [1440 px](evidence/step-09-1/demo-prorrogacoes-1440.png) | [390 px](evidence/step-09-1/demo-prorrogacoes-390.png) |
| Retiradas antecipadas | [1440 px](evidence/step-09-1/demo-retiradas-1440.png) | [390 px](evidence/step-09-1/demo-retiradas-390.png) |
| Cancelamentos | [1440 px](evidence/step-09-1/demo-cancelamentos-1440.png) | [390 px](evidence/step-09-1/demo-cancelamentos-390.png) |
| Histórico | [1440 px](evidence/step-09-1/demo-historico-1440.png) | [390 px](evidence/step-09-1/demo-historico-390.png) |

- [Filtros ativos](evidence/step-09-1/demo-filtros.png), [fila vazia](evidence/step-09-1/demo-fila-vazia.png) e [análise de prioridade](evidence/step-09-1/demo-prioridade.png).
- [Aprovação](evidence/step-09-1/demo-aprovacao.png), [rejeição](evidence/step-09-1/demo-rejeicao.png), [processamento](evidence/step-09-1/demo-processamento.png), [falha](evidence/step-09-1/demo-falha.png) e [conflito](evidence/step-09-1/demo-conflito.png).
- [Tema escuro](evidence/step-09-1/demo-dark.png), [contraste claro](evidence/step-09-1/demo-light-high.png), [contraste escuro](evidence/step-09-1/demo-dark-high.png) e [texto a 200%](evidence/step-09-1/demo-texto-200.png).

Os 31 critérios de apresentação foram atendidos dentro do escopo testado. Os [contratos municipais](39_SECRETARIAT_INTEGRATION_PENDING.md) seguem pendentes. A próxima etapa requer aprovação.
