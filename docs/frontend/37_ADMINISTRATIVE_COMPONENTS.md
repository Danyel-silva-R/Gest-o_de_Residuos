# 37 · Componentes administrativos

## Tabelas e filtros

DataTable em shared/ui/data-display usa table com caption, cabeçalhos de coluna e protocolo como cabeçalho de linha. A lista de colunas define rótulo, conteúdo e, apenas quando necessário, função de ordenação. Botões no cabeçalho alternam o sentido e aria-sort informa a direção. A ordenação opera numa cópia local antes da paginação. A fila não recebe funções de ordenação. A paginação usa cinco linhas por página na demonstração, sem definir limite de API.

Em telas pequenas a rolagem fica na região nomeada da tabela. Essa região recebe foco pelo teclado e uma orientação indica o uso das setas. Campos e indicadores usam grades adaptáveis. As seções dos detalhes passam para uma coluna em telas estreitas ou ampliadas. O texto das situações acompanha a cor.

Busca, intervalo de datas, bairro, situação e prioridade são locais. O resumo de filtros ativos, a contagem e a limpeza preservam o contexto da consulta. Cada alteração recomeça na primeira página. Os dados pessoais da listagem foram limitados ao necessário para localizar o pedido. Não há coluna de nome, telefone, CPF ou endereço completo, nem busca por pessoa. O detalhe recebe apenas os campos fornecidos para visualização.

Não foi adicionado TanStack Table. O escopo atual requer somente ordenação simples de algumas colunas, exibição de coleções pequenas e paginação local. Reavaliar essa escolha quando houver requisitos de paginação remota, virtualização ou ordenação composta.

## Compartilhamento

RequestStatusBadge e as oito situações foram extraídos para shared/requests/status.tsx. O fallback permanece Situação não informada. Results, Collection, PeriodFields, Period, within, Pages e dateLabel ficaram em shared/ui/data-display/collection.tsx. Os arquivos anteriores do cidadão reexportam os símbolos para manter os consumidores e testes compatíveis. Não há importação entre áreas. RequestCard, RequestActions, LocationFields e RequestTimeline continuam no cidadão. AuditTimeline aceita eventos de decisão com responsáveis e datas opcionais, sem exigir uma etapa futura ou uma classificação temporal.

## Confirmações

ReviewDialog usa Dialog controlado. AlertDialog continua adequado às confirmações simples do cidadão. A análise administrativa precisa manter o campo, o erro e a ação de nova tentativa visíveis, por isso não usa fechamento automático ao confirmar. A justificativa é uma proposta de validação local para rejeição e prioridade. Espaços sozinhos não bastam. O campo recebe foco e descrição de erro.

Enquanto a promessa está pendente, a confirmação é desativada e uma referência síncrona impede submissões duplicadas. Falhas preservam o texto. O conflito exige revisão. Sucesso apenas informa a conclusão da demonstração. Desistir, Interromper, Escape, o botão de fechar ou fechamento externo abortam a espera local e descartam o texto. O retorno tardio é ignorado. Fechar uma interface não constitui garantia de desfazer uma futura operação no servidor.

Na etapa 10.1, ReviewDialog delega a Confirmation o controle do diálogo e da espera local. Section e AuditTimeline passam a atender também os [registros de equipamentos](43_CONTAINER_DOMAIN_COMPONENTS.md). Pages usa o nome acessível Páginas de resultados para todas as coleções.
