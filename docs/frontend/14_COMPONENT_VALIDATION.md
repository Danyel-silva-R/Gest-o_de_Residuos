# 14 · Validação dos componentes

## Ambiente e reprodução

Execução em 14/12/2026 no Windows, Node 22.21.0, npm local 10.9.4, Chromium headless 160.0.8195.19 via Playwright 1.66.0, localidade pt-BR, escala de dispositivo padrão 1 e Inter local. Em apps/frontend com as dependências instaladas, use `npx playwright install chromium --only-shell` quando o navegador ainda não estiver instalado.

| Comando | Resultado final |
|---|---|
| npm run typecheck | Sem diagnósticos |
| npm run lint | Sem erros |
| npm run format:check | Aprovado |
| npm run test | 33/33, três arquivos |
| npm run test:coverage | 33/33, instruções 79,68%, ramos 73,43%, funções 76,47%, linhas 80,11% |
| npm run build | Vite concluiu em 4,02 s. JS principal de 355,88 kB ou 113,55 kB gzip |
| npm run test:e2e | 17/17 em 52,6 s. Confirmada a inicialização da aplicação, preview e Storybook |
| npm run build-storybook | Concluído. Vite em 13,87 s. Índice estático com 40 stories e 6 páginas de documentação |

A referência antes das mudanças passou nos sete scripts da aplicação, com 22 testes Vitest, 11 Playwright e cobertura de linhas de 87,06%. O conjunto final inclui todos os testes anteriores. A cobertura Vitest caiu com a ampliação do código. Não contabiliza a execução de outras superfícies no Chromium. Há cobertura parcial de sobreposições, feedback e apresentação de dados no Vitest.

## Cenários e medições

Testes de componentes em tests/components.test.tsx e tests/browser/components.spec.ts. Larguras emparelhadas com temas em 1440 px claro, 768 px escuro, 390 px claro alto e 320 px escuro alto. Foram verificados controles no portal do diálogo, painel longo e campos a 200%, teclado, retorno de foco, seleção, carregamento, mensagens e cores forçadas. Trata-se de uma amostra, sem cruzamento exaustivo de cada componente em toda combinação.

Foram executadas 25 análises axe nos componentes, incluindo janelas em portais, e 9 na galeria da aplicação. Nenhuma violação ou item inconclusivo nos escopos executados. Os testes da biblioteca avaliam a raiz da story ou o diálogo, sem auditar a interface administrativa do Storybook. A aplicação mantém o bloqueio das áreas privadas. O preview responde à rota de desenvolvimento com página ausente.

Razões para 1 obtidas dos estilos computados nos controles do Chromium, com limites de 4,5 para texto e 3 para bordas relevantes e foco. Os 57 valores passaram sem arredondamento na comparação. A tabela mostra valores arredondados e o menor dos nove badges por tema.

| Estado | Claro | Escuro | Claro alto | Escuro alto |
|---|---:|---:|---:|---:|
| Desabilitado | 6,92 | 5,81 | 14,59 | 16,44 |
| Primário em hover | 9,11 | 6,54 | 15,19 | 18,49 |
| Destrutivo ativo | 4,83 | 7,59 | 10,18 | 11,67 |
| Foco do campo | 6,70 | 9,82 | 12,78 | 17,48 |
| Borda inválida | 6,47 | 6,40 | 10,18 | 11,67 |
| Badge mínimo | 5,02 | 6,40 | 10,18 | 11,67 |

A aba selecionada em tema claro atingiu 6,49:1. A medição de contraste complementa os testes de nomes e estados acessíveis. Faltam avaliação manual com leitor de tela, zoom nativo, dispositivos físicos, navegadores adicionais e revisão abrangente da ordem de foco. Os resultados não certificam WCAG 2.2 AA ou eMAG.

## Regressão visual

As quatro referências da área de botões estão em apps/frontend/tests/browser/components.spec.ts-snapshots. A primeira captura criou somente arquivos ausentes. As execuções seguintes compararam as imagens com updateSnapshots definido como none. Aguardar as fontes e reduzir movimento elimina variações evitáveis. Use o mesmo ambiente Windows para reproduzir as referências. Em divergência, verificar a imagem obtida e a diferença em test-results antes de qualquer troca deliberada de referência. Não aprovar alterações automaticamente.

As capturas de documentação são independentes dessas referências. As da etapa 03 são preservadas quando já existentes. As da etapa 04 são geradas novamente pelos cenários de navegador.

- [Catálogo claro](evidence/step-04/catalogo-light.png) e [catálogo escuro](evidence/step-04/catalogo-dark.png)
- [Alto contraste](evidence/step-04/alto-contraste.png) e [variantes de botões](evidence/step-04/botoes.png)
- [Campos](evidence/step-04/campos.png) e [badges](evidence/step-04/badges.png)
- [Diálogo aberto](evidence/step-04/dialog.png) e [feedback](evidence/step-04/feedback.png)
- [Celular](evidence/step-04/mobile.png) e [texto ampliado](evidence/step-04/texto-ampliado.png)

## Alertas de manutenção

O npm sinalizou depreciação de glob 13.0.7, transitivo de @joshwooding/vite-plugin-react-docgen-typescript 0.7.0. Era a última versão da faixa 13 disponível na instalação. Acompanhar a atualização do plugin. O Vite informa partes do catálogo acima de 500 kB, incluindo axe e DocsRenderer. O índice e o diretório de saída do catálogo são independentes da aplicação.
