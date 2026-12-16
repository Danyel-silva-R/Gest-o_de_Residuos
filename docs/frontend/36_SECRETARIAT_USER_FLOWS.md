# 36 · Fluxos da Secretaria

Em apps/frontend execute npm run storybook, abra http://127.0.0.1:6006 e selecione Secretaria. Os endereços desta tabela são propostas sob /secretaria/:municipio dentro do catálogo. Não são rotas utilizáveis na aplicação pública.

| Tela | Sufixo do caminho | Uso |
|---|---|---|
| Visão geral | Sem sufixo | Consultar a atualização, os cinco indicadores fornecidos, recentes e tarefas |
| Solicitações | /solicitacoes | Consultar por protocolo, bairro, situação principal e intervalo de criação |
| Detalhes | /solicitacoes/:id | Conferir o pedido e abrir as ações disponíveis |
| Fila | /fila | Filtrar a sequência fornecida por data de entrada, bairro, prioridade e situação |
| Em atendimento | /solicitacoes/em-atendimento | Conferir equipamento informado, entrega efetiva, previsão de retirada e pedidos relacionados |
| Prorrogações | /solicitacoes/prorrogacoes | Consultar prazo pedido e justificativa e abrir a análise em detalhes |
| Retiradas antecipadas | /solicitacoes/retiradas | Ver pedidos e simular o encaminhamento |
| Cancelamentos | /solicitacoes/cancelamentos | Consultar situação anterior, motivo e consequências informadas |
| Histórico | /solicitacoes/historico | Pesquisar a coleção histórica recebida e consultar eventos |

Os três destinos principais permanecem na barra lateral. Os demais são visualizações do módulo de solicitações, com atalhos locais e a mesma tabela. O histórico tem coleção própria. Os filtros de período usam a entrada na fila, a data do pedido complementar ou a criação da solicitação, conforme a visualização. A situação do filtro é sempre a principal. A busca fica no estado da tela e não é anexada à URL.

## Roteiros

1. Em Fluxo De Analise, escolha Consultar solicitações. Abra SM-2048 pelo protocolo ou Ações → Analisar. Confira o local e o histórico. Selecione Aprovar solicitação ou Rejeitar solicitação. Digite apenas texto fictício. Confirme a demonstração ou desista. A situação original continua intacta.
2. Em Fluxo Da Fila, escolha Consultar fila. A primeira linha tem posição recebida 7 e a segunda não tem posição. Aplique o filtro de prioridade, limpe e confira que a ordem não mudou. Abra SM-2014 e depois Analisar prioridade. O histórico e o contexto ilustram a avaliação, sem decidir uma nova posição.
3. Em Prorrogacoes ou Retiradas, abra o protocolo da solicitação principal. O detalhe apresenta o pedido relacionado. Em Cancelamentos, consulte as consequências fornecidas sem liberar equipamentos.
4. Em Processamento, Falha ou Conflito, abra Aprovar solicitação e confirme para observar a resposta local. Processamento permanece em espera até interrupção. Falha permite nova tentativa no mesmo exemplo. Conflito orienta a fechar e rever os dados.

Os nomes dos exemplos aparecem formatados pelo Storybook. A faixa identifica o ambiente demonstrativo. Nenhuma dessas ações registra uma decisão ou envia notificações.
