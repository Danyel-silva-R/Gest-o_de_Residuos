# 02 · Contratos HTTP

**Uma rota declarada.** A cadeia completa é src/main.ts:5–10 → src/app.module.ts:4–7 → src/health.module.ts:3–14. O prefixo global `api/v1` exclui explicitamente health. Nenhuma operação de negócio está registrada sob o prefixo.

## GET /health

| Aspecto | Contrato observado |
|---|---|
| Objetivo | Informar que o processo responde e há quantos segundos está ativo. |
| Acesso | Público no código. Sem autenticação, perfil, organização ou cabeçalho específico exigido. |
| Entradas | Sem parâmetros de rota. Nenhuma query é lida. Nenhum corpo é definido ou consumido. |
| Saída | HTTP 200 com objeto JSON. O tipo declarado de status é string e o valor emitido é sempre ok. uptime é number, em segundos inteiros, calculado com Math.floor(process.uptime()). |
| Dependências | Nenhuma consulta ao banco ou serviço externo. O tempo é do processo Node, não da disponibilidade acumulada do serviço. |
| Falhas | Nenhuma exceção, validação ou resposta de erro específica declarada para o handler. Sem formato de erro próprio verificável. |
| Estado | Implementada. Contrato lido em src/health.module.ts:5–8 e coberto parcialmente por test/saude.e2e-spec.ts:22–26. Execução local não verificada. |

### Requisição ilustrativa

Usa a porta padrão de src/main.ts:9. Não há JSON de entrada a exemplificar. Enviar um objeto vazio acrescentaria um corpo ausente do contrato.

```http
GET /health HTTP/1.1
Host: localhost:3001

```

### Resposta ilustrativa de sucesso

HTTP 200. O valor 42 exemplifica o arredondamento para baixo e varia conforme o processo. Não é uma medição.

```json
{
  "status": "ok",
  "uptime": 42
}
```

### Limites da evidência

- O teste confirma a expectativa de 200, o literal ok e o tipo numérico. Não verifica integralidade, monotonicidade ou disponibilidade de dados.
- test/saude.e2e-spec.ts:28–30 espera 404 para `GET /api/v1/nao-existe`. Trata-se de um caminho deliberadamente inexistente. O teste não verifica corpo e não sustenta um exemplo JSON de erro.
- O comentário sobre 429 em .env.example:22 descreve uma intenção de limitação de login. Nenhum handler correspondente existe. Não há contratos de sessão, listagem, paginação, mutação ou autorização a simular.

**Recomendação de integração** — Tratar a verificação de vida fora do cliente prefixado. Usá-la apenas para diagnóstico. Antes de consumir novas operações, exigir exemplos de sucesso e erro derivados dos respectivos handlers e testes.
