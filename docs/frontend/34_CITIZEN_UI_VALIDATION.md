# 34 · Validação do portal do cidadão

## Ambiente e execução

Em 15/12/2026, na branch feat/frontend, a base 564606ca já continha no diretório de trabalho as alterações ainda sem commit da etapa 07.1. A execução inicial em apps/frontend aprovou 70 testes Vitest, o build e 36 testes Playwright. Não houve alterações no roteador público, no cliente HTTP, nos arquivos de dependências ou no back-end nesta etapa.

Para reproduzir com o lockfile do pacote, use npm ci e os comandos da tabela com as portas 5191, 5192, 5193 e 6006 livres. O preview usa o build da aplicação. Para isolar as verificações novas, use npm run test -- citizen.test.tsx e npm run test:e2e -- citizen.spec.ts. As capturas de documentação são geradas pela suíte de navegador. Não são referências para atualização automática de snapshots.

| Comando npm run | Resultado |
|---|---|
| typecheck, lint e format:check | Aprovados |
| test | 86 de 86, incluindo os 70 anteriores |
| test:coverage | Mesma suíte sem exclusões adicionais |
| build | Aprovado |
| build-storybook | 96 stories, incluindo as 72 anteriores e 24 em Citizen |
| test:e2e | 48 de 48, incluindo os 36 anteriores |

| Cobertura Vitest | Etapa 07.1 | Etapa 08.1 | Meta |
|---|---|---|---|
| Instruções | 79,70% | 85,42% | 85% |
| Ramificações | 76,00% | 80,27% | 80% |
| Funções | 80,89% | 88,25% | 85% |
| Linhas | 80,42% | 85,98% | 85% |

O arquivo JavaScript principal mediu 407,04 kB e 130,05 kB com gzip. O Storybook emitiu um aviso de arquivos acima de 500 kB após minificação.

## O que foi verificado

- O formulário rejeita campos obrigatórios vazios, limpa avisos de campos preenchidos, move o foco e preserva valores ao voltar. O teste integrado chega aos detalhes em memória. Verifica a URL, o armazenamento local e de sessão e o tráfego durante o fluxo. O Vitest monitora fetch e gravações em Storage. O perfil é de leitura e um filtro de município reinicia a escolha de bairro.
- Há testes para as oito situações propostas, situação desconhecida, ausência de eventos, filtros, intervalo inválido, paginação, estados vazios, carregamento, erro, disponibilidade e calendário. Os diálogos foram abertos pelo teclado e fechados com Escape, verificando foco de retorno. Uma expectativa inicial de evento concluído único foi corrigida para verificar os dois eventos passados fornecidos.
- As oito páginas foram abertas em Chromium com texto a 100% e 200%, em 320, 390, 768, 1024, 1440 e 1920 px. As 96 combinações não tiveram rolagem horizontal do documento. A página inicial também foi exercitada em tema escuro e alto contraste nos dois temas.
- O axe examinou 16 combinações de tela e escala, três temas adicionais e três diálogos. Não registrou violações ou resultados inconclusivos nessas 22 verificações. O escopo é o conteúdo da story ou o diálogo em portal. Permanecem testes manuais com leitores de tela, dispositivos físicos, outros navegadores e zoom nativo. A medição de largura do documento não detecta todos os recortes internos e os resultados não certificam conformidade.
- Em desenvolvimento e preview, os três acessos privados continuam bloqueados. Os caminhos filhos não registrados mostram página não encontrada, inclusive com parâmetro de demonstração. O teste examina nomes de arquivos e marcadores de exemplos no JavaScript de dist. A prévia do cidadão pertence ao catálogo, que tem build separado.
- A suíte antiga regrava as duas imagens do catálogo da etapa 04. Foram devolvidas ao conteúdo inicial com verificação de hash. As referências de regressão foram preservadas.

## Evidências de demonstração

As 29 imagens são do Storybook e utilizam apenas dados fictícios. As datas não são oficiais e não houve envio. Os detalhes incluem a linha do tempo.

| Tela | Desktop | Celular |
|---|---|---|
| Início | [1440 px](evidence/step-08-1/demo-inicio-1440.png) | [390 px](evidence/step-08-1/demo-inicio-390.png) |
| Nova solicitação | [1440 px](evidence/step-08-1/demo-nova-1440.png) | [390 px](evidence/step-08-1/demo-nova-390.png) |
| Minhas solicitações | [1440 px](evidence/step-08-1/demo-solicitacoes-1440.png) | [390 px](evidence/step-08-1/demo-solicitacoes-390.png) |
| Detalhes e linha do tempo | [1440 px](evidence/step-08-1/demo-detalhes-1440.png) | [390 px](evidence/step-08-1/demo-detalhes-390.png) |
| Histórico | [1440 px](evidence/step-08-1/demo-historico-1440.png) | [390 px](evidence/step-08-1/demo-historico-390.png) |
| Disponibilidade | [1440 px](evidence/step-08-1/demo-disponibilidade-1440.png) | [390 px](evidence/step-08-1/demo-disponibilidade-390.png) |
| Cronograma | [1440 px](evidence/step-08-1/demo-cronograma-1440.png) | [390 px](evidence/step-08-1/demo-cronograma-390.png) |
| Perfil | [1440 px](evidence/step-08-1/demo-perfil-1440.png) | [390 px](evidence/step-08-1/demo-perfil-390.png) |

- [Início sem pedido](evidence/step-08-1/demo-sem-pedidos.png) e [cronograma vazio](evidence/step-08-1/demo-sem-limpeza.png).
- [Local](evidence/step-08-1/demo-local.png), [informações](evidence/step-08-1/demo-informacoes.png), [revisão](evidence/step-08-1/demo-revisao.png) e [confirmação demonstrativa](evidence/step-08-1/demo-confirmacao.png).
- [Prorrogação](evidence/step-08-1/demo-prorrogacao.png), [retirada antecipada](evidence/step-08-1/demo-retirada.png) e [cancelamento](evidence/step-08-1/demo-cancelamento.png).
- [Escuro](evidence/step-08-1/demo-dark.png), [alto contraste claro](evidence/step-08-1/demo-light-high.png), [alto contraste escuro](evidence/step-08-1/demo-dark-high.png) e [texto ampliado a 200%](evidence/step-08-1/demo-texto-200.png).

Os 25 critérios foram atendidos no escopo de apresentação. A integração, a autorização efetiva e o isolamento de dados reais dependem dos [contratos pendentes](33_CITIZEN_INTEGRATION_PENDING.md). O módulo da Secretaria não faz parte desta entrega.
