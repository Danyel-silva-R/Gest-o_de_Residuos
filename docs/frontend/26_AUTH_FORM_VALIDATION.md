# 26 · Validação local

As regras descrevem a proposta visual. Os dados são lidos do formulário com FormData somente na demonstração ou nos testes. O envio nativo é cancelado e o método dialog evita o envio padrão pela URL. Nenhum valor de campo é guardado no estado React pelo módulo. O estado contém mensagens locais, confirmação da checagem e visibilidade da senha.

- Nome completo deve conter algum caractere além de espaços. Não há exigência de sobrenome.
- E-mail é obrigatório e passa por uma verificação básica de formato. Isso não comprova existência, titularidade ou cadastro.
- Senha deve estar preenchida. Não há política de complexidade ou tamanho adicional. A comparação da confirmação é literal, incluindo espaços.
- O uso de React Hook Form e Zod foi avaliado. Quatro campos simples com leitura no envio e sem contrato externo não justificaram novas dependências. Reavaliar com regras condicionais ou schemas compartilhados confirmados.

## Acessibilidade

Input preserva Label, associação por identificador, aria-invalid e aria-describedby. O resumo de erros recebe foco depois de uma tentativa inválida. Cada mensagem oferece um botão que move o foco para o campo correspondente. A edição limpa o erro daquele campo e, ao mudar a senha, a comparação anterior perde validade.

PasswordInput alterna entre password e text com um botão cujo nome identifica a ação e o campo. O botão não envia o formulário. É possível colar e usar o teclado. O login usa username para o e-mail e current-password para a senha. Cadastro e redefinição usam new-password. Os demais dados usam name e email. A alternância não altera o valor.
