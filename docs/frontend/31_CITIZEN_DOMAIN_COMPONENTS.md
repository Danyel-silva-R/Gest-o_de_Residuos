# 31 · Componentes e modelos de apresentação

Os modelos são locais. Eles descrevem as necessidades visuais e não fixam nomes, valores ou formatos de transporte do servidor.

| Modelo | Uso |
|---|---|
| Municipality | Nome e bairros disponíveis nos seletores de demonstração |
| Draft | Município, bairro, logradouro, número, complemento, referência, descrição e notas em memória |
| ServiceRequest | Referência interna, protocolo opcional, situação textual, local, datas, descrição, próxima etapa, eventos e ações |
| Milestone | Momento passado, atual ou futuro, título, data e observações fornecidas |
| Action e Feedback | Ações apresentáveis e estado de processamento da demonstração |
| Cleaning | Localidade, bairro, data, descrição, situação, orientações e atualização se fornecidas |
| Availability | Classificação fornecida e atualização opcional |
| Profile | Nome, e-mail, telefone e preferência de comunicação quando fornecidos |
| Collection | Lista, carregamento ou erro de consulta |

Datas usadas em filtros são textos locais no formato AAAA-MM-DD. dateLabel exibe dia, mês e ano sem conversão de fuso. Horários e previsões são textos fornecidos para exibição. A política de fuso do servidor permanece pendente.

## Composição e estados

- Home destaca a ação principal. RequestCard compartilha o resumo com Requests. Details separa previsões de entrega e retirada das datas efetivas. Facts omite atributos sem valor.
- RequestStatusBadge usa texto e cor. As situações propostas são Pendente, Aprovada, Rejeitada, Em fila, Agendada, Em atendimento, Concluída e Cancelada. Valores desconhecidos ou ausentes usam Situação não informada.
- RequestTimeline mantém a ordem recebida, identifica cada fase por ícone e texto e marca o evento atual com aria-current. Sem eventos apresenta um estado vazio.
- RequestActions desenha somente as ações informadas. Dialog permite desistir de prorrogação ou retirada. AlertDialog separa a confirmação de cancelamento. Não há mudança automática de situação.
- LocationFields e PeriodFields são reutilizados nos formulários e filtros. NewRequest usa Progress, Input, Select, Textarea, Alert e Button do projeto. Results alterna entre conteúdo, LoadingState, EmptyState e ErrorState.
- Schedule agrupa CleaningScheduleCard por data. O texto de orientação só aparece quando fornecido. AvailabilityCard representa serviço disponível, limitado, temporariamente indisponível ou sem informação. CitizenProfile é somente leitura.

Os testes usam os mesmos exemplos do catálogo. Os dados sintéticos ficam fora do diretório src e nenhuma configuração de cobertura foi alterada.

## Compartilhamento na etapa 09.1

O [inventário de extrações](37_ADMINISTRATIVE_COMPONENTS.md) registra a origem comum de RequestStatusBadge, Results, PeriodFields, Pages e utilitários. Os imports anteriores continuam válidos.
