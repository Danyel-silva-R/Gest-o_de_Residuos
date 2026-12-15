# 33 · Integrações pendentes

A aplicação pública continua exibindo bloqueio em /cidadao, /secretaria/:municipio e /plataforma. Os caminhos filhos propostos para o cidadão continuam sem registro na aplicação. O Storybook não simula sessão, identidade autorizada, tokens ou permissões. Os dados de exemplo são públicos e sintéticos. A tela de perfil não permite editar dados ou alterar senha.

Antes de criar operações de rede, confirmar com a equipe do servidor os seguintes contratos.

1. Identidade, sessão, proteção de requisições, vínculo municipal e autorização por operação e por registro.
2. Municípios e bairros permitidos, formato de endereço, campos necessários e validações municipais.
3. Criação de solicitação, idempotência, protocolo, retorno de erros e política de repetição.
4. Listagem, filtros, paginação, separação do histórico, detalhes, eventos, datas efetivas e previsões.
5. Ações aceitas por pedido e validação concorrente de prorrogação, retirada antecipada e cancelamento.
6. Classificação de disponibilidade, atualização e programação oficial de limpeza por localidade.
7. Dados de perfil, comunicação e preferências sob responsabilidade da instituição.

Não foram propostos caminhos HTTP, DTOs, novas chaves de consultas privadas ou handlers MSW. A futura integração deverá adaptar respostas verificadas aos modelos de apresentação e aplicar a [estratégia de isolamento](22_QUERY_AND_CACHE.md). A seleção de outro município na prévia filtra exemplos já carregados. A autorização real deve impedir que dados não permitidos sejam entregues ao navegador.

O [inventário de contratos](20_API_CONTRACTS.md) e as [pendências de autenticação](27_AUTH_INTEGRATION_PENDING.md) continuam aplicáveis. A integração e o desenvolvimento da Secretaria dependem de aprovação posterior.
