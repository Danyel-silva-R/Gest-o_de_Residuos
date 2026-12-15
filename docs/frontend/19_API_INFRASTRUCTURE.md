# 19 · Infraestrutura HTTP

O ponto de entrada valida a configuração, aguarda o preparo do ambiente de desenvolvimento e só então monta o roteador. A página pública não faz consultas à API. A rota de desenvolvimento /dev/api carrega ApiDiagnostic sob demanda e usa useHealth. HealthPanel mostra a origem, o modo e a resposta. Diferencia o carregamento inicial da atualização, identifica a última resposta válida e oferece cancelamento e tentativa manual no próprio painel.

## Origem e transporte

Em apps/frontend/.env.local, VITE_API_BASE_URL aceita somente a origem HTTP ou HTTPS, sem credenciais, caminho adicional, consulta ou fragmento. A ausência usa http://localhost:3001. VITE_ENABLE_MOCKS aceita true ou false em desenvolvimento e começa desativada. Reinicie o Vite ao mudar o arquivo. Toda variável VITE_ é pública. Nunca inclua segredos.

Em src/shared/api, client.ts oferece api.get, post, put, patch e delete. Os caminhos começam com uma única barra. Não há prefixo implícito. O cliente verifica a origem resolvida e recusa redirecionamentos. Use options.query para pares escalares. Valores nulos e ausentes são omitidos. Informe o corpo no segundo argumento de post, put e patch ou em options.body para delete. JSON recebe o tipo de mídia quando necessário. Para FormData o navegador calcula o delimitador. Headers adicionais são opcionais. O transporte usa credentials omit e cache no-store.

response.ts devolve undefined em resposta vazia, interpreta JSON e +json ou entrega texto. O tipo genérico por si só não verifica dados. Prefira decode para validar a fronteira. health.ts verifica e projeta apenas os dois campos necessários. O tamanho do contrato dispensou Zod. Contratos de negócio futuros pertencem aos respectivos módulos.

## Falhas e sessão

ApiError diferencia http, network, timeout, cancelled, invalid e configuration. O cliente mantém o código HTTP, descarta detalhes do corpo de erro e mapeia 400, 401, 403, 404, 409, 422, 429, 500, 502, 503 e 504 para mensagens locais. Outros códigos têm mensagem genérica. Falhas de CORS podem parecer falhas de rede. Não há toast duplicado. O temporizador padrão de 10 segundos cobre leitura do corpo. timeoutMs aceita milissegundos inteiros positivos até 2147483647. O primeiro cancelamento determina a causa e a rotina final remove o ouvinte e o temporizador.

A equipe do servidor ainda precisa confirmar o modelo de sessão. Restrinja uma futura política de credenciais à origem confiável. Para cookies, alinhe CORS, atributos dos cookies e obtenção e envio da proteção CSRF em operações mutáveis. Para Bearer, defina antes a emissão, armazenamento, expiração e revogação. A aplicação atual não persiste tokens, renova sessões ou redireciona em 401. A autorização continua no servidor.

Consulte [contratos](20_API_CONTRACTS.md), [simulação](21_MOCK_SERVICE_WORKER.md) e [cache](22_QUERY_AND_CACHE.md).
