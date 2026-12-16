# 42 · Roteiros de demonstração

Em apps/frontend, execute `npm run storybook`. Abra Secretaria e escolha Contêineres, Manutenções ou Ocorrências. Use dados fictícios. Recarregar descarta as alterações locais.

| Sufixo de /secretaria/:municipio | Experiência em MemoryRouter |
|---|---|
| /conteineres | Inventário, busca por código ou patrimônio, local, situação e período de atualização |
| /conteineres/novo | Cadastro com revisão e situação inicial em aberto |
| /conteineres/:id | Características, local informado, contexto, restrições e ações disponíveis |
| /conteineres/:id/editar | Edição dos campos cadastrais |
| /conteineres/:id/historico | Consulta somente leitura em página independente para acomodar sequências extensas |
| /manutencoes e /ocorrencias | Listas com filtros por referência, equipamento, situação e período de registro |
| /manutencoes/novo e /ocorrencias/novo | Formulários demonstrativos |
| /manutencoes/:id e /ocorrencias/:id | Detalhes com histórico e ações |

O item Manutenção da barra lateral mantém o identificador manutencao e aponta para manutencoes. A story Restrições inicia o inventário filtrado. Limpar filtros recupera a amostra. Nenhum novo destino foi acrescentado à barra.

## Percursos

1. Em Contêineres → Inventario, busque PAT 407. Abra CX-Cedro, selecione Editar informações, ajuste a descrição, revise e confirme. Concluir fecha o diálogo. Desistir volta ao registro original.
2. Abra CX-Cedro e escolha Registrar manutenção. Confira o vínculo pré-selecionado, descreva o problema e informe uma data. Experimente uma previsão anterior ao registro e corrija antes de confirmar.
3. Em Ocorrências → Lista, escolha Registrar ocorrência. Mantenha Sem vínculo, descreva uma dificuldade operacional, informe a data, revise e confirme. Sem Equipamento demonstra uma ocorrência associada a atendimento.
4. Marque Somente com restrições. Abra CX-Rio, consulte a trava danificada, a previsão e as referências. Selecione Consultar histórico. Voltar aos detalhes mantém a identificação.
5. Em Manutenções, abra Processamento, Falha ou Conflito. Escolha Concluir manutenção e confirme. Teste Interromper, Tentar novamente ou Desistir conforme o resultado. Escape devolve o foco ao acionador.
