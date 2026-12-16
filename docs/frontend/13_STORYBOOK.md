# 13 · Storybook

## Uso local

Na pasta apps/frontend com Node 22.21.0 e dependências instaladas pelo npm, execute `npm run storybook`. Acesse http://127.0.0.1:6006. Para gerar o catálogo estático, use `npm run build-storybook`. O destino é storybook-static, separado de dist e ignorado no Git. Evite iniciar outra instância na mesma porta durante os testes.

O catálogo usa Storybook 10.6.10, @storybook/react-vite, @storybook/addon-docs e @storybook/addon-a11y da mesma versão. A configuração está em .storybook/main.ts. O Vite do pacote fornece o alias @/ e a integração CSS-first. Não há importação de stories na aplicação. A rota /dev/design-system continua carregada apenas em desenvolvimento e reutiliza Button.

## Organização e controles

- Foundations reúne Colors, Typography, Spacing, Radius, Shadows e Icons.
- Primitives, Forms, Navigation, Data Display, Feedback e Overlays têm Autodocs e exemplos em stories/*.stories.tsx. Use Primitives → Button → Controls para experimentar variantes, estado de carregamento, tamanhos e texto.
- Accessibility apresenta o seletor e menu da aplicação. Na barra superior, escolha o tema, texto de 100 a 200%, movimento e largura do viewport. As opções de aparência são claro, escuro, sistema e dois modos de alto contraste.
- A aparência aplica-se à prévia do componente. A interface administrativa do Storybook tem estilo próprio. O painel Accessibility permite investigar elementos específicos de cada story.

.storybook/preview.tsx aplica os provedores existentes com valores de prévia. Essas instâncias ignoram a leitura e a gravação em gr.theme e gr.access. Ao trocar controles globais o decorator remonta os provedores. Preferências do dispositivo continuam respeitadas. preview.css trata somente apresentação das amostras. Board.tsx e Sample agrupam exemplos sem introduzir layouts da aplicação.

## Layouts

Acesse Layouts para abrir os quatro ambientes e as estruturas isoladas. As prévias internas usam MemoryRouter, sem sessão. Veja [mapa de navegação](16_NAVIGATION_MAP.md) e [cenários responsivos](17_RESPONSIVE_LAYOUTS.md). A lista de stories é definida em stories/Layouts.stories.tsx.

## Testes e manutenção

Com o navegador instalado, rode `npm run build` seguido de `npm run test:e2e`. A configuração inicia a aplicação, o preview e o catálogo. Para repetir só a validação da biblioteca, use `npm run test:e2e -- components.spec.ts`. A inspeção automatizada abre o iframe com playwright=1, passando o addon a execução manual nesta página. O AxeBuilder do Playwright realiza a auditoria sem desativar regras. Dois processos simultâneos de axe no mesmo documento causavam conflito. A inspeção interativa padrão continua automática.

Mantenha stories fora do src. Exponha exemplos sem dados reais e com nomes estáveis. Confira o índice estático e as referências visuais antes de alterar IDs de stories. Consulte [resultados e limitações](14_COMPONENT_VALIDATION.md).

## Diagnóstico HTTP

Em HTTP/Diagnóstico há exemplos de carregamento, conexão indisponível, resposta inválida e sucesso. A tentativa manual troca o estado local sem consultar a API.

## Acesso

A categoria Auth contém [fluxos e estados](25_AUTH_USER_FLOWS.md) isolados em memória. Use somente dados fictícios. A validação local não inicia sessão ou envia e-mail.

## Citizen

Abra Citizen → Fluxo Completo para simular um pedido sem transmissão. Os [fluxos do cidadão](30_CITIZEN_USER_FLOWS.md) usam municípios fictícios e os dados são descartados ao recarregar. O roteiro não depende do MSW.

## Secretaria

Abra Secretaria → Fluxo De Analise ou Fluxo Da Fila para seguir os [roteiros operacionais](36_SECRETARIAT_USER_FLOWS.md). Os exemplos não dependem de credenciais, API ou MSW.

As 31 demonstrações adicionais em Secretaria → Contêineres, Manutenções e Ocorrências compartilham o ambiente municipal. Consulte os [percursos de gestão](42_CONTAINER_USER_FLOWS.md).
