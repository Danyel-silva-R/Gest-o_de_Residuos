# 30 · Fluxos do cidadão

Em apps/frontend, execute npm run storybook, abra http://127.0.0.1:6006 e selecione Citizen → Fluxo Completo. Use somente texto fictício. A faixa verde identifica a demonstração. Os caminhos abaixo são internos ao MemoryRouter. Abrir um deles no endereço da aplicação não dá acesso ao portal.

| Tela | Caminho proposto | Uso |
|---|---|---|
| Início | /cidadao | Solicitar contêiner, ver atalhos, pedido em andamento e próximas ações fornecidas |
| Novo pedido | /cidadao/solicitacoes/nova | Preencher local, descrever a necessidade e conferir |
| Minhas solicitações | /cidadao/solicitacoes | Buscar, filtrar, mudar de página e abrir detalhes |
| Detalhes | /cidadao/solicitacoes/:id | Conferir informações, previsões, datas efetivas, eventos e ações fornecidas |
| Histórico | /cidadao/historico | Consultar a coleção de registros anteriores |
| Disponibilidade | /cidadao/disponibilidade | Consultar a classificação informada e sua atualização |
| Cronograma | /cidadao/cronograma | Selecionar município, bairro e intervalo de datas |
| Perfil | /cidadao/perfil | Consultar dados de exemplo, preferências e orientações de segurança |

## Solicitar e revisar

1. Selecione Solicitar contêiner. O exemplo inicia com um município. Escolha o bairro e informe um logradouro fictício. Número, complemento e referência ficam opcionais. Trocar o município limpa o bairro.
2. Descreva a necessidade. O campo adicional é opcional. A orientação remete à Secretaria para dúvidas sobre materiais e volume.
3. Confira os valores. Voltar preserva os campos entre etapas. Corrija o que for necessário e escolha Confirmar demonstração.
4. Abra Ver detalhes da demonstração. O resumo usa o rascunho local e uma situação de exemplo. Não há número de protocolo, agendamento, histórico gerado, gravação ou envio. A lista de exemplos permanece intacta. Recarregar a prévia descarta a memória.

Os campos obrigatórios são uma proposta para exercitar o fluxo. Campos em branco ou só com espaços não permitem avançar quando exigidos. A revisão mostra somente os dados informados. A validação depende do estado local, sem geolocalização, regras de resíduos ou escolha obrigatória de data. O tamanho e a natureza do formulário permitiram usar React com TypeScript sem novas dependências de formulários ou schemas.

## Consultar

O histórico tem endereço próprio e usa o mesmo componente de listagem com outra coleção. Isso evita classificar um pedido como encerrado apenas pelo texto da situação. Os filtros locais usam protocolo, situação e intervalo inclusivo de criação. A demonstração pagina em grupos de quatro, sem estabelecer tamanho para uma API. O cronograma agrupa eventos fornecidos por data prevista. De e Até são controles de data nativos com aparência definida pelo navegador. Um intervalo invertido gera uma mensagem no campo final.

No exemplo Detalhes, abra uma ação, confira suas consequências e desista ou confirme a demonstração. O exemplo de cancelamento exige confirmação explícita. Escape fecha o diálogo e devolve o foco ao acionador. Processamento, Erro Acao e Sucesso Acao apresentam estados independentes de uma operação real.
