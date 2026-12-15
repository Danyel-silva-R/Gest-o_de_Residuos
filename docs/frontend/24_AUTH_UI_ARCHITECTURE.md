# 24 · Interfaces de acesso

## Escopo aprovado

A etapa 07.1 apresenta quatro páginas públicas sem sessão. O roteador associa cada rota a AuthForm com uma chave distinta para desmontar o formulário ao mudar de fluxo. Nenhuma rota pública passa a opção preview. Os campos, o botão de envio e a visualização de senha ficam desabilitados. Há um aviso antes dos campos. Todos os links permanecem utilizáveis.

AuthLayout em src/app/layouts reutiliza SkipLink, Brand, Preferences e a cena urbana do portal. No desktop, o painel institucional explica o serviço ao lado do formulário. Em telas estreitas, com texto a 200% ou em janelas baixas de largura intermediária, a composição prioriza os campos. O cabeçalho preserva marca, tema e acessibilidade. A altura segue o conteúdo e permite rolagem normal.

Em src/areas/auth, AuthForm organiza os campos, mensagens, resumo e ações. validation.ts contém textos, campos propostos e validações locais. A biblioteca compartilhada oferece Input com ação final opcional e PasswordInput. As páginas usam os tokens de superfície, contraste, foco e tipografia existentes. Ações indisponíveis usam o atributo disabled e uma explicação textual.

## Demonstrações isoladas

stories/Auth.stories.tsx monta o layout em MemoryRouter. A opção preview recebe exclusivamente estados de apresentação. O catálogo rotula as demonstrações e orienta o uso de dados fictícios. As respostas de exemplo ficam nas stories. O controle de visualização e a validação funcionam sem comunicação externa. Não existe sessão no catálogo ou em MSW.

Consulte [fluxos](25_AUTH_USER_FLOWS.md), [validação local](26_AUTH_FORM_VALIDATION.md), [integração pendente](27_AUTH_INTEGRATION_PENDING.md) e [testes](28_AUTH_UI_VALIDATION.md).
