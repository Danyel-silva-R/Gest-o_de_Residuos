# 44 · Regras operacionais

## Levantamento

Os equipamentos são recursos municipais em quantidade variável, compartilhados entre solicitações e limpeza urbana. Reservas simultâneas incompatíveis devem ser evitadas. Retirada física, manutenção concluída e ocorrência resolvida não bastam para inferir disponibilidade. A Secretaria precisa de identificação interna única e histórico preservado. A auditoria e os [requisitos do cidadão](32_CITIZEN_BUSINESS_RULES.md) contextualizam esses pontos. Não há implementação de servidor confirmada para essas regras.

## Vocabulário proposto para validação municipal

| Domínio | Situações apresentadas | Decisão de interface |
|---|---|---|
| Equipamento | Disponível, Reservado, Em uso, Em manutenção, Indisponível | Verde, azul, roxo, âmbar e neutro, sempre com texto. Condição física em seção própria. |
| Manutenção | Registrada, Em andamento, Concluída, Cancelada | Distinguir abertura, trabalho, conclusão e cancelamento facilita consulta. Iniciar, concluir e cancelar só aparecem quando fornecidos. |
| Ocorrência | Registrada, Em análise, Resolvida, Encerrada | Separar análise, solução e encerramento permite discutir se há revisão administrativa após a solução. Essa distinção aguarda validação. |

Nenhuma sequência é obrigatória. Datas são informativas, sem inferência de atraso. O equipamento elegível para manutenção vem da composição. O relato pode envolver apenas uma operação ou atendimento. Não se atribui gravidade nem se altera fila, agenda, atendimento ou equipamento. Não há controle financeiro, frota, GPS ou anexos.

## Restrições e circulação

A consulta usa restrições fornecidas, inclusive em equipamentos em manutenção. Informar indisponibilidade e retirar de circulação solicitam justificativa. Reativar é uma ação independente. Nenhuma ação apaga registros ou efetiva baixa patrimonial. A situação inicial do cadastro permanece indeterminada. Indicadores podem abranger conjuntos diferentes. Disponibilidade consolidada, reservas e elegibilidade exigem [decisões de servidor](45_CONTAINER_INTEGRATION_PENDING.md).
