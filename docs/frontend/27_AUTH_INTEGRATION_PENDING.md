# 27 · Dependências para integração

A revisão da branch feat/frontend na base 564606ca confirmou somente GET /health em apps/backend/src/health.module.ts. AppModule registra HealthModule e main.ts preserva a exceção ao prefixo api/v1. O [inventário HTTP](20_API_CONTRACTS.md) continua aplicável. Não há contrato de autenticação na arquitetura NestJS atual.

| Decisão pendente | Confirmação necessária |
|---|---|
| Entrada | Identificador, operação, campos, limites e tratamento de falhas sem enumeração |
| Cidadão | Dados mínimos, verificação de titularidade e eventuais documentos institucionais |
| Recuperação | Solicitação, resposta neutra, limitação de tentativas e entrega |
| Redefinição | Formato e transporte do link, expiração, uso único e política de senha |
| Sessão e autorização | Política de credenciais e CSRF, validade, saída, identidade, permissões e escopo de organização e município |
| Acesso administrativo | Provisionamento autorizado ou convite, sem cadastro público |

Os campos da interface não são DTOs. Não há chamada HTTP, armazenamento de senha, token, cookie de sessão, renovação ou autenticação simulada. A política do cliente permanece credentials omit. O bloqueio das áreas privadas continua na aplicação. A autorização de cada operação futura cabe ao servidor.

Antes de habilitar o envio, validar os contratos com a equipe responsável, a proteção de dados e o comportamento de erros. Usar a [política de cache](22_QUERY_AND_CACHE.md) para impedir reutilização de contexto entre identidades. Nenhuma dessas decisões é implementada nesta etapa.
