# 05 · Matriz de funcionalidades

**37 funcionalidades solicitadas** — 36 não implementadas e uma parcialmente implementada, considerando monitoramento em sentido amplo. Nenhum dos três ambientes possui interface. A única capacidade técnica implementada é a verificação de vida do processo.

A classificação avalia a entrega observável no commit 48f979a. Os grupos remetem ao [inventário](01_BACKEND_AUDIT.md) e às seguintes evidências comuns a todas as linhas.

- **A** — src/main.ts:5–10, src/app.module.ts:4–7 e src/health.module.ts:3–14 esgotam a aplicação. Só existe health e não há front-end.
- **B** — [Modelo de dados](03_DATABASE_MODEL.md) e package.json:20,30,49. Ferramenta declarada sem modelo ou persistência.
- **C** — .env.example:14–35 e src/main.ts:1–13. Intenções de segurança e worker sem código correspondente.
- **D** — .env.example:5–12 e [isolamento](04_MULTITENANT_SECURITY.md). Separação de papéis de banco planejada sem gestão de organizações.
- **E** — test/saude.e2e-spec.ts:22–30 e [contrato](02_API_CONTRACTS.md). Verificação limitada ao processo.

**Critério** — Implementada exige comportamento completo no escopo avaliado. Parcialmente implementada exige uma parte funcional. Não implementada indica ausência na árvore. Implementada com problemas exige falha concreta em funcionalidade existente. Não foi possível verificar indica falta de evidência para decidir. Dependências isoladas não contam como fluxo parcial.

## Portal do cidadão (13)

| Funcionalidade | Estado | Evidência |
|---|---|---|
| Cadastro e autenticação | Não implementada | A + C |
| Recuperação de senha | Não implementada | A + C |
| Seleção do município | Não implementada | A + D |
| Solicitação de contêiner | Não implementada | A + B |
| Consulta de disponibilidade | Não implementada | A + B |
| Acompanhamento de solicitações | Não implementada | A + B |
| Histórico | Não implementada | A + B |
| Cancelamento | Não implementada | A + B |
| Prorrogação | Não implementada | A + B |
| Retirada antecipada | Não implementada | A + B |
| Cronograma de limpeza urbana | Não implementada | A + B |
| Notificações | Não implementada | A + C |
| Gerenciamento de perfil | Não implementada | A + C |

## Painel da Secretaria Municipal (17)

| Funcionalidade | Estado | Evidência |
|---|---|---|
| Dashboard | Não implementada | A + B |
| Gerenciamento de solicitações | Não implementada | A + B |
| Aprovação e rejeição | Não implementada | A + B |
| Fila de atendimento | Não implementada | A + B |
| Gerenciamento de contêineres | Não implementada | A + B |
| Alocação de equipamentos | Não implementada | A + B |
| Agendamento de entregas e retiradas | Não implementada | A + B |
| Registro de operações | Não implementada | A + B |
| Manutenção | Não implementada | A + B |
| Ocorrências | Não implementada | A + B |
| Cronogramas de limpeza | Não implementada | A + B |
| Gerenciamento de funcionários | Não implementada | A + D |
| Perfis e permissões | Não implementada | A + D |
| Relatórios | Não implementada | A + B |
| Configurações municipais | Não implementada | A + D |
| Integração com WhatsApp | Não implementada | A + C |
| Auditoria | Não implementada | A + B |

## Administração global da plataforma (7)

| Funcionalidade | Estado | Evidência |
|---|---|---|
| Cadastro de prefeituras | Não implementada | A + D |
| Onboarding de organizações | Não implementada | A + D |
| Gerenciamento de administradores municipais | Não implementada | A + D |
| Configurações institucionais | Não implementada | A + D |
| Ativação e desativação de organizações | Não implementada | A + D |
| Monitoramento | Parcialmente implementada | A + E |
| Auditoria global | Não implementada | A + D |

Monitoramento conta apenas com /health. Não há painel global, métricas por prefeitura, alarmes ou verificação de prontidão do banco. Se o recorte for exclusivamente visual, as 37 interfaces estão ausentes. Não foi possível verificar a execução em produção ou a existência de funcionalidades fora da árvore local.
