# 08 · Temas e persistência

## Como usar

Nas páginas públicas, escolha Claro, Escuro ou Sistema no cabeçalho ou em Acessibilidade. Os dois seletores compartilham o mesmo estado. A escolha inicial é Sistema. As áreas bloqueadas preservam seus avisos sem controles adicionais e herdam o estilo aplicado ao documento.

## Fluxo

1. Antes da montagem React, o script no head de index.html lê apenas as duas chaves visuais, valida os dados e aplica data-theme, data-contrast, data-motion e data-scale ao elemento html. Não aguarda a execução do bundle. A escala é aplicada via CSS, mantendo o zoom nativo.
2. AppProviders envolve o cliente de consultas e o roteador com ThemeProvider e AccessibilityProvider. O primeiro controla somente data-theme. O segundo resolve as demais preferências. Ambos sincronizam a raiz em useLayoutEffect.
3. Em src/shared/theme, preferences.ts concentra acesso tolerante a falhas e assinatura das consultas de mídia. O hook remove o listener ao desmontar. Alterar o esquema do dispositivo não substitui uma escolha explícita. light.css e dark.css alinham color-scheme ao modo resolvido para que os controles nativos acompanhem o tema.
4. ThemeSwitcher usa um fieldset com legenda Tema, três rádios e identificação textual. Cada instância usa um nome de grupo próprio. Os ícones Lucide são decorativos.

| Chave local | Conteúdo JSON aceito | Padrão |
|---|---|---|
| gr.theme | string light, dark ou system | system |
| gr.access | scale numérico em 100, 112.5, 125, 150 ou 200, contrast e motion booleanos | 100, false, false |

Dados inválidos voltam aos padrões por campo. Erros de leitura ou gravação não impedem alterações em memória. As preferências pertencem ao navegador por origem, sem vínculo com conta ou município. Não existe sincronização remota nem em tempo real entre abas. O modo efetivo do dispositivo não é persistido como escolha manual.

## Manutenção e política de conteúdo

Ao alterar valores ou chaves, atualizar o script antecipado, os provedores e os testes de recarga juntos. A inicialização usa script inline. Para uma futura CSP restritiva, autorizar seu conteúdo final por hash calculado após o build, fornecer nonce por resposta ou externalizar o script de forma bloqueante na mesma origem. Evitar liberação genérica de scripts inline. Permitir fontes locais. Testar a primeira pintura com armazenamento indisponível e preferência escura. A galeria também usa estilos dinâmicos de amostras somente em desenvolvimento.
