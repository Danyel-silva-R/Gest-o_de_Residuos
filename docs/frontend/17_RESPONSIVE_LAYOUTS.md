# 17 · Layouts responsivos

## Comportamento

Estilos em src/app/layouts/layouts.css. Espaçamento lateral de 16 px até 767 px, 24 px de 768 a 1023 px e 32 px a partir de 1024 px. O conteúdo público possui largura máxima de 76rem. Os cabeçalhos podem crescer em altura e quebrar linhas.

- **Público.** Cabeçalho com marca, links e preferências. Até 1023 px o menu é expansível, usa aria-expanded e fecha com Escape. Em telas estreitas os controles ocupam outra linha. Serviços e orientações passam a uma coluna até 767 px ou com escala de 150% ou 200%.
- **Cidadão.** Navegação abaixo do cabeçalho em telas amplas. Até 767 px, a navegação passa para o fim do contêiner flexível com espaço para a área segura. Não é fixa. Não cobre conteúdo, mas pode exigir rolagem em páginas longas. Em telas estreitas com texto a partir de 150% os quatro itens se dividem em duas colunas.
- **Administração.** Sidebar de 16rem ou 4,5rem, equivalentes a 256 ou 72 px na escala padrão. O cabeçalho tem ao menos 4rem. A barra lateral permanece ao lado do conteúdo com rolagem interna. A seleção de recolhimento existe somente durante a montagem.
- **Menu móvel.** Até 1023 px ou com escala de 150% ou superior, Sheet substitui a sidebar. A seleção fecha o painel. Escape fecha e devolve o foco ao acionador. O menu de conta usa DropdownMenu.

## Acessibilidade

O salto é o primeiro link e aponta para o único main, que recebe foco na navegação entre páginas públicas. Âncoras dão foco às seções. A barra recolhida preserva texto para leitores de tela e Tooltip complementar. Os controles de tema e o diálogo de acessibilidade continuam ligados aos provedores compartilhados. Estados de cores forçadas e movimento reduzido herdam os estilos da fundação. Não há animação obrigatória para transições de layout.

O catálogo permite alternar aparência e escala sem persistir as preferências da aplicação. Para verificar uma alteração, inspecione a rota pública, depois Layouts no Storybook, em 320, 390, 768, 1024, 1440 e 1920 px. Teste também com texto a 200%, tecla Tab, Escape e menus abertos. Resultados em [18](18_LAYOUT_VALIDATION.md).
