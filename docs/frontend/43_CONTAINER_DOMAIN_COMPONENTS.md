# 43 · Componentes e modelos de apresentação

| Peça | Responsabilidade |
|---|---|
| EquipmentListing | Combina Collection, DataTable, Results, Pages e PeriodFields. Busca e ordenação só abrangem as linhas recebidas. As opções dos filtros vêm dessa amostra. |
| AvailabilitySummary | Renderiza Summary por rótulo. 0 é zero, null é desconhecido, na indica que não se aplica e ausência de valor indica informação não fornecida. |
| ContainerStatusBadge e StatusBadge | Associa texto e cor ao contexto. Usa rótulo neutro para situação ausente ou desconhecida. |
| EquipmentDetails, Section e RestrictionInfo | Exibem identificação, dados opcionais, contexto, datas e impedimentos. A localização é a última informada, sem rastreamento. |
| AuditTimeline | Mantém a ordem recebida de AuditEvent, inclusive responsável, solicitação e complemento opcionais. Histórico vazio é explícito. |
| EquipmentForm | Reaproveita cadastro e edição, e alterna campos de manutenção e ocorrência conforme a área. |
| Confirmation | Controla revisão, justificativa, estado pendente, falha, nova tentativa, conflito e sucesso. ReviewDialog conserva as decisões específicas de solicitações. |

## Identificação e vínculos

Container usa id opaco como chave técnica. O código operacional legível é proposto para identificação mesmo sem patrimônio. O patrimônio e a descrição são opcionais. Geração, formato e unicidade dependem do servidor. ContainerLocation contém o texto do local e a atualização opcional. OperationalRestriction recebe motivo, início, previsão e referências. A listagem usa locais sintéticos resumidos. Uma integração deve fornecer projeções sem endereço residencial ou identificação pessoal.

Maintenance e Occurrence compartilham datas e metadados de apresentação. A primeira exige referência ao equipamento e admite previsão e conclusão efetiva. A segunda admite atendimento e equipamento independentes. Cada registro pode receber ações. EquipmentData fornece seções com coleções, indicadores e opções de formulário independentes. Não há DTO de rede.

## Validação e espera

ContainerDraft, MaintenanceDraft e OccurrenceDraft descrevem valores de edição. O estado do formulário reúne os campos e valida somente os aplicáveis. Código sem espaços em branco como único conteúdo, descrição do problema, equipamento para manutenção e data válida são propostas locais conforme o fluxo. Capacidade e unidade são condicionais. Aceita decimal positivo com vírgula ou ponto. A previsão não antecede o registro. Não há limites institucionais ou teste de unicidade local.

As regras cabem em uma função pura e campos controlados. React Hook Form e Zod não foram necessários. O primeiro erro recebe foco e as mensagens usam aria-describedby. Uma referência ao AbortController impede duplicação. Interromper ou desmontar invalida retornos tardios. Falha mantém os dados. Conflito exige sair da confirmação e revisar. Fechar não garante cancelamento futuro no servidor.
