# 29 · Portal do cidadão

## Limite desta entrega

As oito telas são apresentações isoladas. O módulo em apps/frontend/src/areas/citizen recebe os dados por propriedades e comunica interações por funções. Não importa contratos do servidor, serviços HTTP, estado de sessão ou fixtures. O cliente HTTP, o MSW e o roteador público permaneceram inalterados. O único contrato confirmado continua sendo GET /health.

O arquivo stories/citizen/Portal.tsx compõe CitizenLayout e MemoryRouter. As rotas ficam nesse exemplo. O módulo usa as preferências do catálogo, os tokens do projeto e os componentes existentes. As opções de navegação são Início, Minhas solicitações, Cronograma e Perfil. Em telas estreitas, a barra ocupa o fim da página sem cobrir o conteúdo. Nova solicitação e detalhes pertencem à seção Minhas solicitações. O histórico usa a mesma seção. A disponibilidade parte do início.

As apresentações do catálogo usam stories/citizen/fixtures.ts, com dois municípios fictícios, bairros, datas fixas e referências DEMO. A demonstração permite comparar localidades sem atribuir uma identidade ou mudar permissões. O município que identifica a prévia no cabeçalho não muda ao filtrar o cronograma. Nenhum componente fixa Tucuruí ou Breu Branco. A composição futura deverá receber o contexto autorizado pelo servidor.

## Organização

| Arquivo em src/areas/citizen | Finalidade |
|---|---|
| models.ts | Tipos da apresentação e formatação de datas civis |
| common.tsx | Seleção de local, intervalo, dados opcionais, paginação e estados de coleções |
| Services.tsx | Início, disponibilidade, calendário em lista e perfil |
| NewRequest.tsx | Rascunho, etapas, validação e revisão |
| Requests.tsx | Lista, histórico, detalhes, eventos e ações |
| citizen.css | Composição das telas e adaptação aos tokens existentes |

Os cartões acomodam conteúdo de largura variável. A grade começa com uma coluna, passa a duas em 720 px e os atalhos podem ocupar quatro colunas a partir de 1100 px. A 150% e 200% a grade volta a uma coluna. O componente de página gerencia o foco na navegação. O formulário move o foco para a etapa ou o primeiro erro, e os diálogos usam as primitivas compartilhadas.

Consulte [fluxos](30_CITIZEN_USER_FLOWS.md), [componentes](31_CITIZEN_DOMAIN_COMPONENTS.md), [regras](32_CITIZEN_BUSINESS_RULES.md), [integração](33_CITIZEN_INTEGRATION_PENDING.md) e [validação](34_CITIZEN_UI_VALIDATION.md).
