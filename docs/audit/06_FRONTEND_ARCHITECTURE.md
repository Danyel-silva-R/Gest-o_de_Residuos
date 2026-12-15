# 06 · Proposta de arquitetura do front-end

**Decisão recomendada após aprovação** — Manter apps/backend intacto e iniciar um único pacote independente em apps/frontend, com três áreas de navegação. O [inventário](01_BACKEND_AUDIT.md) mostra um pacote npm com lock próprio, nenhum workspace raiz e nenhum cliente legado. Um pacote adicional permite compartilhar componentes sem exigir migração do build atual. Reavaliar aplicações separadas se a administração global exigir implantação ou origem independente.

## Organização proposta, ainda inexistente

| Espaço dentro de apps/frontend/src | Responsabilidade |
|---|---|
| app | Inicialização, roteador, provedores de sessão, contexto e erros globais |
| areas/cidadao | Navegação voltada ao celular, histórico e formulários quando contratados |
| areas/secretaria | Layout de trabalho, listas e operações municipais |
| areas/plataforma | Navegação e carregamento independentes para operações globais |
| features | Casos de uso por capacidade confirmada, incluindo validação, consultas e testes próximos ao código |
| shared/ui | Componentes visuais acessíveis, sem chamadas HTTP ou permissões embutidas |
| shared/api | Transporte, cancelamento, interpretação da resposta e erros técnicos |
| shared/config | Configuração pública validada de origem e ambiente |

**Stack sugerida** — React com TypeScript estrito e Vite para o pacote, React Router para dividir navegação e carregar cada área sob demanda, TanStack Query para estado remoto, React Hook Form e Zod para formulários. É uma escolha proposta para aproveitar TypeScript e validação tipada (tsconfig.json:2–17 e package.json:35). Nenhuma dessas escolhas do cliente é requisito do servidor. Avaliar renderização no servidor caso publicação indexável do portal se torne requisito. Adiar workspace e extração de bibliotecas até haver consumidores reais.

## Componentes e experiência

- Definir no design system cores semânticas, escala tipográfica, espaçamento, contraste, foco e tamanhos de toque. Começar por campo com erro associado, botão, alerta, diálogo, lista, tabela e estados de carregamento, vazio e falha.
- No portal, priorizar uma coluna e confirmação legível em telas pequenas. Na Secretaria, manter filtros e ações acessíveis por teclado e adaptar tabelas para leitura compacta sem perder informações. No painel global, destacar o alcance de cada operação. Usar texto além de cor para estados.
- Tratar nome e identidade municipal como dados configuráveis quando disponíveis. Não criar variantes fixas para as duas cidades. Componentes compartilhados não devem importar módulos das áreas.

## Integração e estado

1. Configurar uma origem pública por ambiente de desenvolvimento, teste e produção. Nenhuma variável privada de .env.example:5–32 deve compor o bundle. Preferir mesma origem quando viável. Se as origens diferirem, validar CORS no navegador com o back-end antes da integração.
2. Separar caminho de diagnóstico e prefixo de negócio. O único consumo justificável hoje é GET /health na raiz (src/main.ts:7 e [02](02_API_CONTRACTS.md)). Não usar sucesso como sessão válida. Não gerar cliente Swagger até existir especificação publicada e conferida.
3. Manter estado visual local e filtros não sensíveis na URL quando apropriado. Concentrar sessão e contexto ativo em provedores. Chaves de cache devem distinguir área, identidade, organização e parâmetros. Evitar persistir dados pessoais no navegador.
4. Na troca de organização, suspender a tela anterior, cancelar requisições, limpar dados e validar o novo contexto antes de renderizar. Descartar respostas tardias do contexto anterior. Ao sair, invalidar sessão conforme contrato e limpar cache.
5. Adotar proteção de rotas conforme capacidades efetivamente retornadas. Distinguir sessão em resolução, acesso público, autenticado e negado. Bloquear por padrão áreas restritas sem contexto válido. Toda autorização continua no servidor. A área global exige autorização própria conforme [04](04_MULTITENANT_SECURITY.md).
6. Definir transporte de sessão somente após acordo sobre cookies ou outro mecanismo. Se adotados cookies, alinhar credenciais e CSRF. Nunca expor segredos do servidor ou decidir privilégios com base em um valor local.
7. Derivar esquemas de campos e mensagens dos contratos de cada operação. Distinguir campo inválido, falha de transporte, sessão expirada e recusa de acesso apenas quando identificáveis. Preservar entradas recuperáveis, focar o primeiro erro e evitar repetição automática de gravações. Não exibir detalhes internos.

## Estratégia de testes proposta

- Vitest e Testing Library para renderização responsiva, teclado, validações, estados de acesso e descarte de respostas antigas.
- Testes de contrato com exemplos validados pelo back-end. Hoje apenas status e uptime possuem exemplo sustentado pelo código. Cobrir também resposta inesperada e indisponibilidade de rede simulada.
- Playwright em celular e desktop para navegação direta, retomada após expiração, troca municipal, logout e retorno pelo histórico. Acrescentar fluxo completo cidadão–Secretaria quando houver operações reais. Testes da interface complementam os testes de isolamento no servidor.
- Manter verificações de tipos, lint, testes e build independentes por pacote. Revisar contratos no mesmo ciclo das mudanças de API. Não importar classes internas do NestJS no navegador.
