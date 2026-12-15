# 25 · Fluxos de acesso

| Rota pública | Campos propostos | Navegação |
|---|---|---|
| /login | E-mail e senha atual | Esqueci minha senha leva à recuperação. Criar conta abre o cadastro |
| /cadastro | Nome completo, e-mail, senha e confirmação | Retorno ao login |
| /recuperar-senha | E-mail | Retorno ao login |
| /redefinir-senha | Nova senha e confirmação | Entrada direta sem interpretar parâmetros. Retorno ao login |

Todas oferecem Voltar ao início. A redefinição não é aberta a partir de um pedido de recuperação. Esse encadeamento depende do mecanismo que o servidor vier a definir. O cadastro público se destina somente a cidadãos. Não há escolha de perfil, município ou cadastro administrativo.

## Como avaliar

Em apps/frontend, execute npm run dev para ver a indisponibilidade pública e npm run storybook para exercitar a categoria Auth na porta 6006. O grupo oferece o layout, os quatro formulários, PasswordInput, validação e mensagens de erro. O modo de demonstração permite digitação e validação local. A aprovação local não anuncia sucesso de autenticação.

O catálogo também mostra falha de conexão, processamento, falha inesperada, rejeição genérica de acesso, link inválido ou expirado e serviço indisponível. Solicitação recebida usa texto neutro sobre a existência da conta. A conclusão da redefinição aparece somente no exemplo isolado. Esses estados não são gerados por temporizadores, tokens ou requisições.
