# 15 · Arquitetura dos layouts

Os arquivos de apresentação ficam em apps/frontend/src/app/layouts. O [roteamento](16_NAVIGATION_MAP.md) mantém a aplicação pública separada das demonstrações. Não há serviços de sessão, dados operacionais, autorização ou acesso HTTP nesta etapa.

## Composição

| Estrutura | Responsabilidade |
|---|---|
| PageFrame.tsx | Brand, SkipLink, Preferences, PageContainer, PageHeader e RestrictedPage. Contêiner com main único, alvo de salto, foco por navegação e suporte a âncoras. |
| PublicLayout | PublicHeader com navegação responsiva e acesso a preferências. PublicFooter com identificação e retorno ao topo. |
| CitizenLayout | Cabeçalho com município, preferências e navegação de quatro destinos. Perfil integra a navegação. |
| MunicipalLayout | Encaminha a instituição e o contexto municipal ao AdministrativeShell. |
| PlatformLayout | Seleciona o contexto global, sem município. O globo, a identificação textual e o destaque roxo diferenciam a plataforma. |
| AdministrativeShell | Gerencia expansão local, Sidebar, AdministrativeHeader e MobileNavigation. Compartilha Breadcrumb, Sheet, Avatar, DropdownMenu, IconButton, Separator e Tooltip da biblioteca. |
| Identity.tsx | OrganizationIdentity aceita municipality, organization, context e logo em Institution. O nome já identifica a instituição, portanto a imagem complementar tem alt vazio. UserMenu delega a ação de perfil ao consumidor. |

As páginas podem ser inseridas com children ou, futuramente, com Outlet. active identifica o destino apresentado. onNavigate recebe um Destination e onProfile delega a interação de conta. A presença dessas funções permite demonstrar transições locais, sem validar permissão. A aplicação ainda não registra páginas filhas privadas.

## Isolamento e estados

Os avisos de acesso bloqueado usam RestrictedPage, sem cabeçalho de uma sessão autenticada. O roteador usa LoadingState na inicialização. A falha de rota e o ErrorBoundary continuam levando à página de erro com saída para o início. Notice apresenta autenticação indisponível, cadastro indisponível e página inexistente. A story PageContainer demonstra LoadingState, ErrorState e EmptyState. Não há simulação de sessão expirada.

Somente stories/Layouts.stories.tsx fornece um município fictício, identidade demonstrativa e navegação de prévia. Ali o estado React muda textos e a seleção local. Esses dados não são importados pelo roteador de produção. As preferências do catálogo usam as mesmas instâncias de componentes e o modo preview dos provedores, sem gravar no armazenamento da aplicação.

O início público usa a ilustração vetorial decorativa CityScene, criada para a plataforma. O conteúdo explica o uso previsto sem associar serviços a municípios, prazos ou regras específicas. O desenho é dispensável para a compreensão e fica oculto em cores forçadas.

## Ampliação da prévia do cidadão

CitizenLayout permanece com quatro itens principais. A [composição da etapa 08.1](29_CITIZEN_PORTAL_ARCHITECTURE.md) fornece conteúdo e navegação via propriedades no Storybook.
