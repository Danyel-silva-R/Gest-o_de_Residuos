# 22 · Consultas e cache

AppProviders cria um QueryClient estável por montagem. As políticas ficam em src/shared/query. Dados permanecem frescos por 30 segundos. Consultas inativas ficam em memória por cinco minutos. O foco da janela não dispara recarga. retryOnMount fica desativado. Não há persistência do cache.

## Falhas e cancelamento

Uma consulta pode repetir uma vez após um segundo em falha de rede, timeout ou HTTP 500, 502, 503 e 504. Nenhuma repetição automática de mutações, cancelamentos, configuração inválida, validação, 401, 403 ou demais 4xx. O 429 exige ação manual. Se futuramente houver repetição por limite de taxa, interpretar Retry-After em segundos ou data antes de agendar.

O diagnóstico usa staleTime zero, networkMode always para observar falhas e retry false para deixar o primeiro resultado visível. O signal da consulta chega ao Fetch. Cancelar usa cancelQueries com a chave exata. A tentativa manual usa refetch. Não existe mutação de saúde nem invalidação periódica.

## Escopo

A chave atual contém área pública, origem, modo e recurso health. Simulação e servidor têm caches distintos. Para recursos privados futuros, ordenar os segmentos por área, identidade autenticada, organização, município quando aplicável, recurso, identificador e parâmetros normalizados. Usar identificadores estáveis sem tokens nem dados pessoais. Não consultar enquanto o contexto necessário estiver incompleto.

Após uma mutação confirmada, invalidar com invalidateQueries apenas as listas e detalhes afetados dentro do mesmo escopo. Em troca de organização ou saída, interromper novas consultas, aguardar cancelQueries do contexto anterior, remover entradas com removeQueries e descartar resultados tardios antes de abrir o novo contexto. Na saída completa limpar também o cache de mutações com clear. A equipe deve definir o vínculo com a sessão real antes de implementar esse fluxo.
