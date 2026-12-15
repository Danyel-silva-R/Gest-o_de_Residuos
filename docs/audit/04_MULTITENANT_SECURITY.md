# 04 · Isolamento municipal e segurança

**Conclusão** — O único recurso público retorna estado do processo. Não manipula dados municipais. O repositório ainda não permite demonstrar isolamento ou vazamento entre prefeituras. Os riscos abaixo são preventivos e não indicam exploração confirmada.

## O que existe

| Dimensão | Resultado e fonte |
|---|---|
| Identificação e seleção | src/main.ts:5–10 e src/health.module.ts:3–8 não extraem organização de domínio, URL, cabeçalho, sessão ou corpo. Não há cadastro de Tucuruí ou Breu Branco na árvore descrita em [01](01_BACKEND_AUDIT.md). |
| Separação de dados | .env.example:5–12 prevê papéis distintos e menciona BYPASSRLS. Ausência de esquema, políticas por linha e clientes em [03](03_DATABASE_MODEL.md). Privilégios reais não verificáveis. |
| Funcionários e permissões | src/app.module.ts:4–7 e src/health.module.ts:11–14 não registram identidade, vínculos, perfis, autorização ou escopo de funcionário. Papéis de banco não definem perfis de usuário. |
| Cadastro e administração | Mesmo grafo sem onboarding, configurações individuais, ativação, desativação, administração global ou trilha de ações. |
| Sessão e navegador | .env.example:14–32 descreve sessão, CSRF, origens, tentativas, recuperação e Argon2. src/main.ts:1–13 não configura cookies, CORS ou mecanismos próprios de autenticação. package.json:29–35 apenas declara bibliotecas. |
| Segredos | scripts/verificar_segredos.py:13–37,45–72 verifica padrões específicos em arquivos rastreados e novos não ignorados, excetua o próprio script e .env.example e mascara a linha a partir do quinto caractere. Não cobre todos os formatos ou histórico. .gitignore:8–11 tem escopo local ao back-end. |

## Riscos condicionais e critérios recomendados

Prioridade indica quando tratar cada risco. A avaliação deriva das lacunas acima. Os cenários são critérios futuros de aceitação em ambiente de teste, sem operações executadas nesta auditoria.

| Momento | Risco | Controle recomendado e evidência de aceite |
|---|---|---|
| Antes de dados municipais | Confiança em município escolhido na interface | Definir política de acesso público e autenticado por operação. Servidor valida vínculo e permissão a cada ação restrita. Ausência de contexto ou vínculo revogado deve impedir acesso. |
| Antes da persistência compartilhada | Consultas ou alterações atravessarem organizações | Delimitar leituras, gravações, relações, contagens e exportações. Com duas organizações sintéticas, confirmar que operações restritas de A nunca retornam nem alteram dados de B. Conferir estado após recusa. |
| Antes de compartilhar conexões | Contexto municipal residual entre requisições | Se houver políticas por linha, limitar contexto à transação. Testar alternância e concorrência entre A e B, inclusive após falha, com papel real da aplicação. |
| Antes do painel global | Conexão privilegiada usada por fluxo comum | Separar credenciais e impedir acesso do módulo municipal ao cliente global. Restringir operações globais por autorização explícita e registrar ator, organização, ação e resultado sem segredos. |
| Antes do login web | Política de sessão e origens indefinida | Acordar expiração, revogação, recuperação de uso único e limites de tentativa. Se houver cookies, definir HttpOnly, Secure, SameSite e defesa CSRF. Validar origens permitidas e recusadas no navegador. |
| Antes de alternar município | Conteúdo anterior permanecer visível | Particionar cache por identidade e contexto. Descartar respostas atrasadas, limpar dados no logout e testar troca, retorno pelo navegador e revogação de vínculo. |
| Antes de incluir outro pacote | Arquivos locais sensíveis fora do escopo do ignore | Definir exclusões para o novo pacote, revisar exemplos manualmente e verificar a rotina com valores sintéticos. Nunca incorporar credenciais de banco ao cliente. |

**Decisões de produto em aberto** — Relação entre município e organização, possibilidade de múltiplos vínculos, dados públicos, alcance das funções municipais e poderes da administração global. Não fixar uma correspondência entre cidade e organização nem codificar perfis até a equipe definir essas regras.
