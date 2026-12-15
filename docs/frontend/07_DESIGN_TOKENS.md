# 07 · Tokens de design

A integração CSS-first do Tailwind 4 começa em src/shared/theme/base.css. tokens.css define a escala e liga as propriedades CSS às utilidades via @theme inline. light.css e dark.css fornecem as bases. high-contrast.css sobrescreve os valores conforme o par de atributos do documento.

## Paleta efetiva

Os dois primeiros modos preservam a [identidade aprovada](05_DESIGN_FOUNDATIONS.md). Os dois últimos são a proposta desta etapa. Utilizam fundos puros, bordas fortes e foco azul profundo ou amarelo. Cores de estado são amostras sem significado operacional atribuído.

| Propriedade | Claro | Escuro | Claro alto | Escuro alto |
|---|---|---|---|---|
| --primary | #166534 | #4ADE80 | #00431C | #87FFAD |
| --primary-hover | #14532D | #22C55E | #002D10 | #C0FFD3 |
| --primary-foreground | #FFFFFF | #052E16 | #FFFFFF | #000000 |
| --primary-subtle | #DCFCE7 | #14532D | #DCFCE7 | #103221 |
| --background | #F8FAFC | #09090B | #FFFFFF | #000000 |
| --surface | #FFFFFF | #18181B | #FFFFFF | #000000 |
| --foreground | #0F172A | #FAFAFA | #000000 | #FFFFFF |
| --muted | #64748B | #A1A1AA | #303030 | #E5E5E5 |
| --border | #E2E8F0 | #3F3F46 | #000000 | #FFFFFF |
| --success | #15803D | #4ADE80 | #00431C | #87FFAD |
| --warning | #B45309 | #FBBF24 | #613000 | #FFE377 |
| --error | #DC2626 | #F87171 | #890000 | #FFABAB |
| --information | #2563EB | #60A5FA | #002A80 | #A8D7FF |
| --muted-foreground | #475569 | #A1A1AA | #222222 | #F5F5F5 |
| --muted-background | #F1F5F9 | #27272A | #F5F5F5 | #171717 |
| --input | #64748B | #A1A1AA | #000000 | #FFFFFF |
| --focus | #1D4ED8 | #93C5FD | #002A80 | #FFEE00 |
| --purple | #7E22CE | #C084FC | #480079 | #E7BAFF |

O token muted original fica disponível para referência. Use muted-foreground para leitura secundária. O claro original sobre background tem contraste inferior a 4,5:1. A borda decorativa border delimita seções, enquanto input delimita controles. A seleção combina primary, texto sublinhado e o estado nativo do rádio.

| Aliases | Aplicação |
|---|---|
| secondary e secondary-foreground | Fundo neutro e texto base |
| accent e accent-foreground | Destaque sutil e texto principal verde |
| destructive e destructive-foreground | Error com branco no claro ou preto no escuro |
| ring, focus, selected | Contorno externo e seleção |
| popover e popover-foreground | Superfície e conteúdo do diálogo |
| disabled e overlay | Texto secundário e fundo preto translúcido do modal |
| green, blue, amber, red, purple, gray | Amostras de cor nomeadas |

## Escalas

- Inter Variable local (Fontsource), WOFF2 com troca de fonte durante a carga. O build inclui Inter-LICENSE.txt. Pilha alternativa system-ui e sans-serif.
- Tamanhos e pesos com base de 16 px. title e indicator 2rem/600, page 1,5rem/600, section 1,25rem/600, card 1rem/600, body 0,875rem/400, button 0,875rem/500 e caption 0,75rem/400. Altura de linha 1,25 acima de 16 px e 1,5 nos demais. Leitura no portal e campo demonstrativo em 1rem.
- Espaçamento de 0,25rem multiplicado por 1, 2, 3, 4, 5, 6, 8, 10, 12 e 16. Raios sm, lg, xl, 2xl e circle equivalentes a 4, 8, 12, 16 e 9999 px na base.
- Traço de 1 px. Foco de 3 px com afastamento de 3 px e espessura de 4 px em alto contraste. Sombras panel e popup, painel sem sombra no alto contraste. Transição de fundo de 140 ms com ease-out. Camadas skip 20 e menu 30, com diálogo modal na camada superior nativa.

Os exemplos da galeria não definem uma biblioteca de componentes. Veja a [validação](10_DESIGN_VALIDATION.md).
