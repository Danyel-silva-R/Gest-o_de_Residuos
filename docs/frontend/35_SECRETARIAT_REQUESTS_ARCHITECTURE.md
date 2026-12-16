# 35 · Secretaria municipal e análise de pedidos

## Escopo

A revisão em feat/frontend, base f6fdeb48, encontrou uma árvore limpa antes dos testes. O último commit do servidor era 96d92a8d. AppModule continua importando apenas HealthModule. GET /health é a única operação exposta e está fora do prefixo em main.ts. O [inventário](20_API_CONTRACTS.md) continua válido. O [plano original](../audit/08_IMPLEMENTATION_PLAN.md) já indicava que a ordenação da fila e as decisões dependeriam de regras futuras.

A etapa 09.1 é uma apresentação no Storybook. As rotas da aplicação, as configurações de credenciais, os handlers MSW, o servidor e o banco não foram alterados. Todas as operações demonstrativas ficam em memória, sem sessão ou permissões simuladas.

## Arquitetura

- src/areas/secretaria/models.ts define as entradas da apresentação. MunicipalRequest reúne identificação, localização, datas e referências opcionais. QueueEntry recebe ordem contextual, espera e prioridade. OperationalSummary recebe indicadores, tarefas e registros recentes independentes. Operation, ExtensionRequest e CancellationRecord separam os dados dos pedidos complementares da situação principal. AuditEvent descreve eventos recebidos. AvailableAction define nomes de controles que o consumidor pode disponibilizar.
- Listing.tsx contém Overview e Listing. A diferença entre consultas está na coleção fornecida, nas colunas e na data filtrada. Nenhuma consulta classifica automaticamente um registro como histórico ou elegível.
- Details.tsx exibe seções preenchidas. Review.tsx apresenta eventos e confirmações. A atualização da interface depende do retorno de Review, uma função local de apresentação que recebe um sinal de interrupção. Não há DTO ou serviço administrativo.
- stories/secretaria/Workspace.tsx liga MunicipalLayout ao MemoryRouter. A organização é identificada no cabeçalho. O município vem da propriedade de contexto. A configuração de stories/secretaria/fixtures.ts usa uma cidade fictícia e dados determinísticos. stories/Secretaria.stories.tsx disponibiliza os cenários. Nenhuma área de src importa as fixtures.
- A navegação conserva a barra lateral, a versão móvel, os breadcrumbs da seção, as preferências e o menu da etapa 05. Destinos fora da demonstração mostram uma mensagem de indisponibilidade.

Consulte [fluxos](36_SECRETARIAT_USER_FLOWS.md), [componentes](37_ADMINISTRATIVE_COMPONENTS.md), [regras](38_QUEUE_AND_REVIEW_RULES.md), [integração](39_SECRETARIAT_INTEGRATION_PENDING.md) e [validação](40_SECRETARIAT_UI_VALIDATION.md).
