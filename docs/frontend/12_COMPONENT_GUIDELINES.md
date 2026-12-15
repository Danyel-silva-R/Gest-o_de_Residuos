# 12 · Convenções dos componentes

## Composição

- Importe diretamente do [módulo](11_COMPONENT_LIBRARY.md). Mantenha regras de domínio, navegação da aplicação, autorização e requisições fora de shared/ui.
- Preserve os tokens de [07](07_DESIGN_TOKENS.md) e os utilitários da classe base. cn compõe classes com clsx e tailwind-merge, incluindo o grupo de tamanhos tipográficos locais. Revise conflitos de tamanho e cor ao estender variantes.
- Use CVA para combinações estáveis de variantes. Prefira classes estáticas detectáveis pelo Tailwind. Estilos de superfície, foco, switch e portais ficam em components.css, base.css e tokens.css.
- Antes de importar novos arquivos do registro shadcn, confira nomes, aliases e dependências. Evite sobrescrever as adaptações locais com o gerador. A cor base slate é uma opção do registro. A paleta efetiva é a do projeto.

## Semântica e interação

1. Use texto de ação explícito. IconButton requer label. A variante link continua sendo botão para ações. Use um link real para mudar de endereço. Ao enviar formulários, declare type="submit" e passe loading durante a operação.
2. Use label visível mesmo com placeholder. Informe required e error junto a instruções específicas. IDs são gerados quando omitidos. aria-describedby preserva referências externas e acrescenta instruções e erro. Escolha entre valor controlado e valor inicial. No grupo de rádio, use name exclusivo e opções com valores distintos.
3. Forneça gatilho focalizável que aceite props e ref ao usar asChild. Não aninhe botões. Mantenha título, descrição e nome da ação de confirmação inequívocos. AlertDialog inicia em Cancelar. Para ações assíncronas que exijam manter a janela aberta, a composição atual deverá evoluir antes de integrar o fluxo.
4. Dialog, AlertDialog e Sheet isolam a interação por Radix. Popover não bloqueia a página. Escape deve devolver o foco. Texto do Tooltip é complementar. As camadas em document.body herdam os atributos do elemento html. Reserve espaço para contorno de foco e rolagem interna em 200%.
5. Em Tabs e DropdownMenu use as setas para navegar e Enter para ativar ações. Diferencie a seleção com texto e sublinhado. Escreva em Badge o significado desejado. Forneça em Avatar um nome que identifique o conteúdo mesmo se a imagem falhar.
6. Use LoadingState para anunciar um processo. Spinner e Skeleton são decorativos. Para avisos temporários, Toast usa Radix pela região de anúncio, pausa e fechamento acessível. Duração padrão de oito segundos com botão de fechar. Monte uma instância controlada por vez. Não há fila global. Mantenha erros importantes disponíveis em Alert ou ErrorState com orientação de recuperação.

## Revisão

Confira tamanhos, foco e ordem de Tab, teclas de ativação, entrada inválida e indisponível, temas, contraste, movimento reduzido, texto longo, quebra de linha e zoom. Inclua testes por nome e função, story e evidência se alterar a aparência. A automação não substitui a revisão de leitores de tela.
