# 39 · Integrações municipais pendentes

O único contrato confirmado permanece GET /health. A área não utiliza Fetch, QueryClient ou MSW para simular operações. Não há login administrativo, token ou atribuição de papéis. A URL do exemplo usa um identificador fictício fixo de navegação. Ela não escolhe o conjunto de registros nem identifica uma organização autorizada. O município é fornecido pela composição do catálogo.

## Antes da integração

- Definir autenticação, expiração, vínculo municipal e autorização por registro e ação. Recepcionista, funcionário, operador e administrador são atores em estudo. Não há matriz de permissões confirmada.
- Validar filtros, contagens, atualização dos indicadores, paginação e ordenação no servidor. A lista local é uma amostra e os indicadores têm fonte separada.
- Definir quais dados de identificação, endereço, contato e histórico podem ser retornados para cada finalidade. O servidor deve excluir campos desnecessários antes de responder. A ausência de um botão não impede acesso por si só.
- Confirmar estados e operações da solicitação principal e dos pedidos complementares. Definir visibilidade de justificativas, responsáveis, registros de alteração, datas e fusos.
- Confirmar a fonte da ordem da fila, posições opcionais, espera, critérios de prioridade e conflitos. A operação de revisão deve ter proteção contra duplicidade e alterações concorrentes. Validar versão do registro, recarga após conflito e política de repetição antes de ligar o diálogo a um serviço.
- Separar solicitação de retirada, encaminhamento, execução física, liberação do recurso e eventuais notificações. Não foi implementada comunicação via WhatsApp.

A futura autorização de Tucuruí, Breu Branco e outros municípios deve ocorrer no servidor. Aplicar o [isolamento de cache](22_QUERY_AND_CACHE.md) ao mudar de contexto e revisar a [política de sessão](19_API_INFRASTRUCTURE.md) com o back-end. Não há proposta de novos caminhos HTTP ou formatos de DTO nesta etapa.

A apresentação da [gestão de contêineres](41_CONTAINER_MANAGEMENT_ARCHITECTURE.md) permanece isolada. Consulte os [contratos pendentes](45_CONTAINER_INTEGRATION_PENDING.md).
