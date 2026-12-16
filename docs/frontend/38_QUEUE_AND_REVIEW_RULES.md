# 38 · Fila e análise de solicitações

O [levantamento do cidadão](32_CITIZEN_BUSINESS_RULES.md) e os requisitos operacionais desta etapa orientam a interface. A [auditoria histórica](../audit/05_FEATURE_MATRIX.md) e o código atual não confirmam regras executáveis de atendimento. Os requisitos confirmados para esta entrega são de apresentação, privacidade e isolamento do catálogo.

| Assunto | Comportamento da prévia | Decisão institucional ou técnica pendente |
|---|---|---|
| Análise municipal | Ações fornecidas por registro, confirmação separada e histórico recebido | Responsáveis, limites de competência e transições válidas |
| Aprovação | Não reserva recurso, nem cria data ou posição | Relação entre aprovação, fila e alocação |
| Rejeição | Texto livre exigido apenas na demonstração | Obrigatoriedade do motivo e visibilidade da justificativa |
| Fila | Ordem original após filtro e paginação. Posição, espera e prioridade vêm dos dados | Critério, desempate, concorrência e atualização |
| Prioridade | Contexto, valor atual, eventos e justificativa. Sem pontuação ou reordenação | Critérios institucionais e responsáveis pela decisão |
| Prazo de uso | A proposta é de dois dias, com possível extensão por mais um dia. A tela exibe apenas dados fornecidos | Contagem, elegibilidade, limites e condições de prorrogação |
| Retirada antecipada | Encaminhamento ilustrativo | Confirmação física, atualização de disponibilidade e comunicação |
| Cancelamento | Exibe situação anterior, motivo e efeitos quando fornecidos | Critérios e destino de equipamentos já entregues |
| Disponibilidade | A quantidade pode variar e ações de limpeza podem utilizar recursos | Inventário, restrições e integração com cronogramas |
| Histórico | Coleção independente e eventos na ordem recebida | Retenção, auditoria de decisões e controle de acesso |

As oito situações herdadas são rótulos de apresentação. A solicitação principal pode estar em atendimento enquanto um pedido complementar aguarda análise. A existência de uma ação vem do contexto, sem condicionamento por idade, endereço, condição social ou situação textual. O frontend não toma decisões de prioridade e não executa operações municipais.
