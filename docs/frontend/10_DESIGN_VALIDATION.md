# 10 · Validação visual da etapa 03

## Reprodução local

Em apps/frontend, com as dependências instaladas, execute `npm run dev` e abra /dev/design-system na origem indicada. O cabeçalho alterna temas e abre o menu. A galeria exibe amostras, tipografia, dimensões, sombras, ícones, foco e controles demonstrativos. Não contém dados reais.

Para reproduzir a suíte em uma máquina nova, após npm ci, use os comandos abaixo. O primeiro instala o navegador e só precisa ser repetido quando necessário.

```sh
npx playwright install chromium --only-shell
npm run build
npm run test:e2e
```

playwright.config.ts inicia Vite e preview em 127.0.0.1 nas portas 5191 e 5192. Mantenha-as livres. A partir da etapa 04, a suíte também inicia o Storybook em 6006 e preserva as capturas existentes em evidence/step-03. O roteador usa import.meta.env.DEV e importação sob demanda. Em produção, a URL retorna a tela de página ausente. O teste inspeciona também a ausência de identificadores da galeria no JS e CSS de dist.

## Execução final em 14/12/2026

| Verificação | Observação |
|---|---|
| npm run typecheck, lint e format:check | Aprovados individualmente |
| npm run test | 22/22 em dois arquivos, 14 originais e 8 adicionais |
| npm run test:coverage | 22/22. Instruções 85,93%, ramos 83,33%, funções 88,13%, linhas 87,06%. Linhas de shared/theme e shared/accessibility em 100%. A medição V8 do Vitest não inclui a execução no navegador |
| npm run build | 2.295 módulos, 5,96 s, JS principal 355,83 kB ou 113,54 kB gzip. Fontes locais e licença incluídas |
| npm run test:e2e | 11/11 em 24 s no Chromium headless 160.0.8195.19. Desenvolvimento e preview verificados |
| Reflow | 390, 768 e 1440 px em 100% e 200%. Sem rolagem horizontal da página. Diálogo verificado também a 200% |

A suíte cobre as rotas públicas, bloqueio das áreas internas, fonte carregada, teclado, foco, recarga, restauração, preferências do dispositivo e abertura do diálogo em forced-colors. As larguras são simulações de viewport. A ampliação usa a preferência da aplicação.

## Contraste no Chromium

Razões para 1 derivadas das propriedades CSS computadas na galeria. Testes usam valores sem arredondamento. Limiares aplicados de 4,5 para texto e 3 para foco e borda funcional.

| Combinação | Claro | Escuro | Claro alto | Escuro alto |
|---|---:|---:|---:|---:|
| Texto sobre fundo | 17,06 | 19,06 | 21,00 | 21,00 |
| Texto secundário sobre superfície | 7,58 | 6,91 | 15,91 | 19,26 |
| Texto do botão principal | 7,13 | 8,55 | 11,54 | 16,94 |
| Texto do botão em hover | 9,11 | 6,54 | 15,19 | 18,49 |
| Verde principal sobre destaque sutil | 6,49 | 5,23 | 10,51 | 11,29 |
| Foco sobre superfície | 6,70 | 9,82 | 12,78 | 17,48 |
| Borda de campo sobre superfície | 4,76 | 6,91 | 21,00 | 21,00 |

axe-core executou nove análises sem violações ou itens inconclusivos. Em cada um dos quatro modos foram aprovadas 33 regras na galeria e 19 com o diálogo aberto. Uma análise adicional da galeria clara em 390 px a 200% aprovou 33 regras. Não há declaração de conformidade integral. Permanecem as [validações manuais](09_ACCESSIBILITY.md).

## Evidências

- Desktop em [claro](evidence/step-03/desktop-claro.png), [escuro](evidence/step-03/desktop-escuro.png) e [alto contraste claro](evidence/step-03/desktop-alto-contraste.png).
- Celular em [claro](evidence/step-03/mobile-claro.png), [escuro](evidence/step-03/mobile-escuro.png) e [texto a 200%](evidence/step-03/mobile-ampliado.png).
- [Menu de acessibilidade aberto](evidence/step-03/menu-acessibilidade.png).
