# 09 · Acessibilidade compartilhada

Meta de projeto WCAG 2.2 AA, com eMAG como referência complementar. O alcance dos testes está descrito em [10](10_DESIGN_VALIDATION.md).

## Operação por teclado

- Tab no início expõe o link de salto de PageFrame. Enter leva ao conteúdo principal. A navegação pública move o foco para main quando muda o caminho. O utilitário sr-only do Tailwind oculta apenas visualmente o link em repouso, a legenda e os rádios nativos.
- No grupo Tema, use as setas para mudar a escolha. Texto, sublinhado e estado marcado complementam a cor. O contorno acompanha o rótulo do rádio.
- Acessibilidade abre um dialog modal nativo. O primeiro controle é Fechar. Tab e Shift+Tab circulam pelo diálogo. Escape fecha e devolve o foco. O painel pode rolar em telas pequenas.
- Diminuir texto e Aumentar texto percorrem 100%, 112,5%, 125%, 150% e 200%. O output nativo comunica a escala como região de status. Os extremos desabilitam a operação correspondente. Texto padrão altera só a escala.
- Alto contraste e Reduzir animações são caixas de seleção independentes. Restaurar todas as preferências seleciona Sistema, retorna a 100% e remove as duas escolhas manuais.

## Preferências efetivas

AccessibilityProvider e AccessibilityMenu ficam em src/shared/accessibility. O alto contraste combina a preferência manual com prefers-contrast: more. O movimento reduzido combina a escolha manual com prefers-reduced-motion: reduce, também atendido diretamente no CSS. Enquanto o dispositivo exigir a opção, o controle correspondente indica sua origem e fica desabilitado. A restauração respeita o dispositivo.

O navegador mantém controle das cores em forced-colors. Bordas, foco e seleção recebem cores de sistema. As paletas de alto contraste não utilizam filtros de inversão. A escala usa porcentagem na raiz e rem nos textos. Controles principais têm alvo de pelo menos 44 px de altura. O link de salto e o gerenciamento de foco foram mantidos juntos em PageFrame para evitar repetição.

## Verificação manual pendente

Revisar anúncios e retorno de foco com leitor de tela, zoom nativo, rolagem com teclado, alternância de preferências no sistema operacional real e dispositivos de toque. Repetir os cenários em navegadores adicionais quando os componentes definitivos forem introduzidos.
