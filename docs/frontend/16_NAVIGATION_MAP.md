# 16 · Mapa de navegação

## Rotas efetivas

O roteador em src/app/router/routes.tsx determina o que é montado. Os links do cabeçalho público ficam em src/app/layouts/publicLinks.ts. Nenhum parâmetro de demonstração concede acesso.

| Caminho | Comportamento |
|---|---|
| / | Portal público, apresentação e orientações |
| /#servicos | Âncora para os três serviços planejados e aviso de indisponibilidade |
| /#atendimento | Âncora com orientações de acesso |
| /login e /cadastro | Entrada e cadastro de cidadão, com envio desativado |
| /recuperar-senha e /redefinir-senha | Recuperação e nova senha desativadas, sem leitura de tokens |
| /cidadao | Aviso de acesso bloqueado |
| /secretaria/:municipio | Aviso de acesso bloqueado para todo identificador |
| /plataforma | Aviso de acesso bloqueado |
| /dev/api | Diagnóstico de saúde exclusivo de desenvolvimento |
| /dev/design-system | Galeria carregada apenas em desenvolvimento |
| * | Página não encontrada, inclusive para caminhos filhos sem registro |

## Destinos planejados

A configuração em src/app/layouts/navigation.ts agrupa identificador, texto, ícone, grupo e disponibilidade. Todos os itens privados permanecem com available igual a false. Os [oito caminhos propostos do cidadão](30_CITIZEN_USER_FLOWS.md) existem apenas no roteador em memória da prévia. Os identificadores servem para seleção local e não são contratos de rota. O estado visual usa aria-current="page" e destaque de peso ou contorno.

| Ambiente | Grupo | Destinos |
|---|---|---|
| Cidadão | Portal do cidadão | Início, Minhas solicitações, Cronograma, Perfil |
| Secretaria | Principal | Visão geral, Solicitações, Fila de atendimento |
| Secretaria | Operações | Contêineres, Agenda, Cronogramas de limpeza, Ocorrências, Manutenção |
| Secretaria | Administração | Funcionários, Permissões, Bairros, Relatórios, Configurações, Integração WhatsApp, Auditoria |
| Administração global | Plataforma | Visão geral, Organizações, Administradores, Monitoramento, Auditoria, Configurações |

Os dois ambientes administrativos oferecem Perfil no cabeçalho. Na prévia, a escolha apresenta o estado de indisponibilidade. O breadcrumb acompanha o grupo e a seção. O catálogo usa MemoryRouter, não modifica rotas de produção e não cria uma identidade autenticada.

## Integração futura

Vincular os destinos aos caminhos somente quando houver escopo funcional aprovado. O futuro contexto de autenticação deve estabelecer identidade, o contexto de organização deve validar o município e as permissões devem limitar navegação e operações. Cada acesso a dados exige validação de servidor. Visibilidade e seleção de itens são exclusivamente apresentação.

## Consultas municipais

Os [caminhos de apresentação](36_SECRETARIAT_USER_FLOWS.md) mantêm Visão geral, Solicitações e Fila na seção principal. As cinco consultas auxiliares usam navegação local dentro de Solicitações. Nenhuma foi adicionada à aplicação.

O [mapa de equipamentos](42_CONTAINER_USER_FLOWS.md) reutiliza os itens Contêineres, Manutenção e Ocorrências. Histórico e restrições são destinos internos do inventário demonstrativo.
