# 18 · Validação dos layouts

## Resultados de 14/12/2026

| Comando npm run | Resultado |
|---|---|
| typecheck, lint e format:check | Aprovados |
| test | 37 de 37, incluindo os 33 anteriores |
| test:coverage | 84,70% das instruções, 81,97% das ramificações, 84,44% das funções e 85,04% das linhas |
| build | Aprovado. JavaScript principal de 397,23 kB, 126,68 kB com gzip |
| test:e2e | 24 de 24, incluindo os 17 anteriores e a comparação das 11 novas referências |
| build-storybook | Aprovado com aviso de tamanho de arquivos gerados. 51 stories, das quais 11 em Layouts, e 6 entradas de documentação |

As 51 execuções do axe, incluindo 17 dos layouts, terminaram sem violações detectadas nem resultados inconclusivos. Os 17 critérios de aceitação foram atendidos dentro do escopo testado. A infraestrutura HTTP permanece pendente de aprovação.

A inspeção inicial revelou quebra dos números das etapas da página pública. O ajuste preserva a largura desses marcadores. Também foram revistos o caminho de navegação do perfil e a ordenação dos imports. A suíte anterior regrava duas capturas do catálogo em evidence/step-04. Após os testes, as imagens originais foram recuperadas com conferência SHA-256.

## Como reproduzir

Use apps/frontend com Node 22.21.0 e dependências já instaladas. Execute npm run dev para abrir a aplicação e npm run storybook para o catálogo em http://127.0.0.1:6006. As estruturas internas estão apenas no grupo Layouts do catálogo. Para usar a suíte automatizada, libere as portas 5191, 5192 e 6006 antes de executar npm run build e npm run test:e2e. Para filtrar a etapa, execute `npm run test:e2e -- layouts.spec.ts`.

O Playwright usa Chromium headless no Windows com viewport em pixels CSS, localidade pt-BR, fontes locais e escala do dispositivo 1. As referências estão em tests/browser/layouts.spec.ts-snapshots. Foram criadas apenas as imagens ausentes dessa suíte. A configuração padrão compara as capturas sem atualizar os arquivos de referência. Não misture as imagens de documentação abaixo com as referências de regressão.

## Escopo da validação

- Os quatro layouts foram exercitados a 320, 390, 768, 1024, 1440 e 1920 px nas escalas 100% e 200%, medindo a largura do documento. A página pública padrão foi visitada diretamente na aplicação. O texto ampliado foi testado com os controles globais das stories. As três áreas privadas foram visualizadas apenas no catálogo.
- Onze referências cobrem cada layout a 390 e 1440 px, barra recolhida e administração global nos modos escuro e claro com alto contraste.
- A navegação foi verificada com teclado, âncoras, abertura e fechamento por Escape, retorno de foco, estado ativo, caminhos de navegação, menu de conta, alternância da barra e seleção móvel. Testes de produção verificam as três áreas bloqueadas mesmo com parâmetro de demonstração.
- As auditorias de layouts usam axe na página pública ou no conteúdo isolado da story e nos painéis renderizados em portal. Não auditam a interface do gerenciador do Storybook.
- Essa amostra não atesta conformidade integral com WCAG 2.2 AA ou eMAG. Permanecem revisão em leitor de tela, zoom nativo, testes em aparelhos físicos e em outros navegadores. A largura do documento não detecta sozinha todos os possíveis recortes internos.

## Evidências

| Ambiente | Desktop | Celular |
|---|---|---|
| Público | [Página inicial](evidence/step-05/public-desktop.png) | [Página inicial](evidence/step-05/public-mobile.png) |
| Cidadão | [Portal](evidence/step-05/citizen-desktop.png) | [Navegação inferior](evidence/step-05/citizen-mobile.png) |
| Secretaria | [Barra expandida](evidence/step-05/municipal-desktop.png) e [recolhida](evidence/step-05/municipal-recolhida.png) | [Conteúdo](evidence/step-05/municipal-mobile.png) e [menu](evidence/step-05/municipal-menu.png) |
| Plataforma | [Administração global](evidence/step-05/platform-desktop.png) | [Conteúdo](evidence/step-05/platform-mobile.png) e [menu](evidence/step-05/platform-menu.png) |

Também foram capturados o [tema escuro](evidence/step-05/administrativo-escuro.png), o [alto contraste](evidence/step-05/administrativo-contraste.png) e a [escala de texto de 200%](evidence/step-05/texto-ampliado.png).
