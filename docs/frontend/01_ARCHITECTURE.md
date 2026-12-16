# 01 · Arquitetura

Uma aplicação React, um pacote npm e um build em apps/frontend. O pacote não depende de arquivos internos do NestJS. A [auditoria](../audit/01_BACKEND_AUDIT.md) descreve o ponto de partida anterior à fundação. Não há workspace ou instalação na raiz.

## Inicialização e limites

src/main.tsx monta StrictMode e o roteador do navegador. AppProviders envolve a validação da origem pública e as instâncias de QueryClientProvider e RouterProvider em ErrorBoundary. O cliente de consultas é preservado durante a vida do provedor. O roteador também dispõe de errorElement para falhas de navegação ou carregamento. Ambos mostram uma saída para o início sem detalhes internos.

| Caminho | Layout | Comportamento atual |
|---|---|---|
| / | PublicLayout | Apresentação, serviços previstos e orientações de acesso |
| /login | AuthLayout | Formulário de entrada indisponível |
| /cadastro | AuthLayout | Cadastro público de cidadão desativado |
| /recuperar-senha e /redefinir-senha | AuthLayout | [Interfaces de recuperação](24_AUTH_UI_ARCHITECTURE.md) sem envio ou token |
| /cidadao | RestrictedPage | Bloqueio |
| /secretaria/:municipio | RestrictedPage | Bloqueio para qualquer município |
| /plataforma | RestrictedPage | Bloqueio |
| * | PublicLayout | Mensagem de página não encontrada |

A galeria em /dev/design-system é carregada sob demanda em desenvolvimento. Os layouts internos são inspecionados apenas no Storybook, sem importação no roteador. Veja [arquitetura dos layouts](15_LAYOUT_ARCHITECTURE.md). Não há rotas filhas privadas, sessão fictícia, parâmetro de demonstração ou consulta a dados protegidos. O bloqueio visual não concede autoridade ao cliente. Antes de expor operações reais, definir autenticação, autorização por operação e validação do vínculo municipal no servidor, conforme [análise de segurança](../audit/04_MULTITENANT_SECURITY.md).

## Extensão futura

ThemeProvider e AccessibilityProvider já envolvem os provedores de dados e navegação. Consulte [temas](08_THEME_SYSTEM.md) e [acessibilidade](09_ACCESSIBILITY.md). AuthProvider, TenantProvider e PermissionProvider dependem dos contratos. Ao introduzir dados remotos, separar cache por identidade, área e organização, invalidar ao sair e impedir reaproveitamento de respostas tardias. O parâmetro municipio é apenas parte da URL.

A [biblioteca de componentes](11_COMPONENT_LIBRARY.md) reside em src/shared/ui. O [Storybook](13_STORYBOOK.md) tem build próprio e usa os mesmos provedores em prévia.

A origem não contém prefixo. [GET /health](../audit/02_API_CONTRACTS.md) é o diagnóstico na raiz. O prefixo api/v1 fica reservado aos contratos de negócio que vierem a ser confirmados. Apenas /dev/api consulta a saúde em desenvolvimento. Consulte a [infraestrutura HTTP](19_API_INFRASTRUCTURE.md).

## Portal do cidadão

O [módulo de apresentação](29_CITIZEN_PORTAL_ARCHITECTURE.md) é montado apenas no catálogo e nos testes. A aplicação mantém o bloqueio e não importa as telas privadas.

## Secretaria municipal

O [ambiente de análise e fila](35_SECRETARIAT_REQUESTS_ARCHITECTURE.md) usa MunicipalLayout com navegação em memória no catálogo. O roteador da aplicação permanece bloqueado.
