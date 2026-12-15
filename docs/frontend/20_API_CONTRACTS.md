# 20 · Inventário de contratos

Revisão de 15/12/2026 na branch feat/frontend, base 901e946. A [auditoria inicial](../audit/02_API_CONTRACTS.md) permanece como registro histórico. A última alteração encontrada em apps/backend foi 96d92a8. A migração para NestJS substituiu a base Express e TypeORM. Rotas de autenticação presentes em commits antigos não integram o servidor atual.

## Confirmado no código

| Campo | Contrato observado |
|---|---|
| Método e caminho | GET /health, fora de api/v1 |
| Finalidade | Verificar se o processo responde e informar seus segundos de execução |
| Parâmetros e corpo | Sem parâmetro de rota, consulta consumida, cabeçalho especial ou corpo |
| Resposta | HTTP 200, JSON com status igual a "ok" e uptime igual a Math.floor(process.uptime()) |
| Segurança e contexto | Público, global, sem sessão, organização ou município |
| Erros | Nenhum código de falha ou envelope específico declarado |
| Fontes em apps/backend | src/main.ts configura a exceção ao prefixo e APP_PORT com padrão 3001. src/app.module.ts importa HealthModule. src/health.module.ts declara HealthController.verificar. test/saude.e2e-spec.ts espera 200, status ok e uptime numérico |

O frontend exige uptime inteiro seguro e não negativo. Não há verificação de banco, filas ou integrações externas. O caminho inexistente usado para testar 404 no servidor e o recurso sintético da suíte do frontend são apenas testes.

## Lacunas e divergências

- **Documentado, mas não implementado** — nenhum outro contrato HTTP completo localizado. O exemplo de ambiente menciona sessão, CSRF, CORS e limitação de login. Essas opções não estão conectadas ao bootstrap ou a handlers registrados.
- **Proposto e aguardando validação** — alinhar política de credenciais, proteção CSRF, formato de erro, tratamento de 429 e escopo municipal antes de criar contratos. Nenhum caminho é presumido.
- **Indisponível** — operações de negócio e autenticação, DTOs, guards, schemas de validação e especificação OpenAPI utilizável. Há dependências de Swagger e Prisma no manifesto, sem inicialização de Swagger, schema Prisma ou migrations encontrados no pacote. Não há alteração de modelo verificável em relação à auditoria. Reavaliar geração de tipos quando existir uma especificação validada contra os handlers.

O bootstrap não habilita CORS explicitamente. Para acesso entre origens, validar a configuração efetiva do servidor ou da infraestrutura quando disponível. Não foram alterados TLS, CORS ou o back-end.
