# 46 · Validação da gestão municipal

A etapa 10.1 cobre apresentação com dados sintéticos. O roteiro completo está em [Fluxos](42_CONTAINER_USER_FLOWS.md). Para repetir a validação, trabalhe em apps/frontend com as portas locais do Playwright livres.

## Execução

| Verificação | Resultado |
|---|---|
| npm run typecheck, npm run lint e npm run format:check | Aprovados |
| npm run test e npm run test:coverage | 119 testes, incluindo 106 anteriores e 13 novos |
| npm run build | Aplicação compilada |
| npm run test:e2e | 80 testes Chromium, incluindo 62 anteriores e 18 novos |
| npm run build-storybook | 150 stories, incluindo 119 anteriores, mais 6 documentos |
| npm run evidence -- equipment.spec.ts | 18 testes e 27 capturas em step-10-1 |

| Métrica | Etapa 09.1 | Etapa 10.1 | Referência |
|---|---:|---:|---:|
| Instruções | 88,12% | 89,50% | 85% |
| Ramificações | 84,52% | 87,47% | 80% |
| Funções | 90,06% | 90,58% | 85% |
| Linhas | 88,88% | 90,17% | 85% |

Nenhuma métrica recuou. Não houve alteração nas exclusões de cobertura ou instalação de dependências. Na linha de base, um Storybook pré-existente na porta 6006 ficou indisponível durante a execução. Os 14 casos afetados passaram ao repetir com o servidor gerenciado pelo Playwright. A ordem de imports e as expectativas sobre o prefixo de erro dos campos foram corrigidas. O build do catálogo mantém o aviso de blocos acima de 500 kB.

## Critérios e limites

- **1 a 12.** Workspace, MunicipalLayout, indicadores externos, inventário variável, estados desconhecidos, localização, histórico, cadastro e edição estão cobertos por tests/equipment.test.tsx e tests/browser/equipment.spec.ts. A amostra com seis linhas e total 24 exercita a separação entre página e consolidado.
- **13 a 22.** Manutenção com elegibilidade externa, ocorrências com ou sem equipamento, restrições, revisão e ações fornecidas preservam o estado recebido. As demonstrações não reservam nem liberam recursos.
- **23 a 29.** [Componentes compartilhados](43_CONTAINER_DOMAIN_COMPONENTS.md), carregamento, erro, vazio e confirmações estão no catálogo. Os testes cobrem justificativa, falha, nova tentativa, conflito, interrupção, respostas tardias e clique duplicado. Foram verificadas 14 telas em 320, 390, 768, 1024, 1440 e 1920 px com texto a 100% e 200%, sem transbordamento horizontal da página. A tabela tem rolagem própria. O inventário também foi examinado em tema escuro e nos dois altos contrastes. As 35 análises axe nos recortes de páginas e diálogos da nova suíte não reportaram violações. Teclado, Escape, retorno de foco e navegação móvel foram exercitados. Esses resultados não certificam WCAG ou eMAG. Faltam validação com tecnologias assistivas e outros navegadores.
- **30 a 32.** Os testes acessaram desenvolvimento e preview. A base privada continua bloqueada e caminhos internos sem registro mostram página não encontrada. O fluxo monitorado verificou requisições, URL e ausência do texto de teste em localStorage e sessionStorage. A inspeção dos arquivos JavaScript de produção não encontrou marcadores das fixtures. A demonstração não comprova isolamento real de servidor.
- **33 a 38.** Suítes e builds aprovados. As 119 imagens anteriores mantiveram a mesma assinatura SHA-256 de caminhos, conteúdo e datas de modificação. A suíte normal confere integridade e não atualiza snapshots. Código do servidor, banco, migrations e contratos foram preservados. A [integração](45_CONTAINER_INTEGRATION_PENDING.md) aguarda validação.

## Arquivos de implementação

- src/areas/secretaria ganhou Confirmation, Section e equipment/{Details, Form, Listing, Status, equipment.css, models, validation}. Details, Review e models da Secretaria reutilizam as extrações. O rótulo de paginação em shared/ui/data-display/collection.tsx atende todas as coleções.
- stories/secretaria ganhou EquipmentPages e equipment, com composição opcional em Workspace. Conteineres, Manutencoes e Ocorrencias têm arquivos de stories próprios.
- Os testes novos estão em tests/equipment.test.tsx e tests/browser/equipment.spec.ts. Os guias 06, 13, 16, 37 e 39 foram atualizados e os documentos 41 a 46 registram a entrega.

## Evidências

- [conflito](evidence/step-10-1/demo-conflito.png)
- [conteineres detalhes 1440](evidence/step-10-1/demo-conteineres-detalhes-1440.png)
- [conteineres detalhes 390](evidence/step-10-1/demo-conteineres-detalhes-390.png)
- [conteineres edicao 1440](evidence/step-10-1/demo-conteineres-edicao-1440.png)
- [conteineres historico 1440](evidence/step-10-1/demo-conteineres-historico-1440.png)
- [conteineres indisponivel 1440](evidence/step-10-1/demo-conteineres-indisponivel-1440.png)
- [conteineres inventario 1440](evidence/step-10-1/demo-conteineres-inventario-1440.png)
- [conteineres inventario 390](evidence/step-10-1/demo-conteineres-inventario-390.png)
- [conteineres registro 1440](evidence/step-10-1/demo-conteineres-registro-1440.png)
- [conteineres registro 390](evidence/step-10-1/demo-conteineres-registro-390.png)
- [conteineres restricoes 1440](evidence/step-10-1/demo-conteineres-restricoes-1440.png)
- [conteineres vazio 1440](evidence/step-10-1/demo-conteineres-vazio-1440.png)
- [dark high](evidence/step-10-1/demo-dark-high.png)
- [dark](evidence/step-10-1/demo-dark.png)
- [falha](evidence/step-10-1/demo-falha.png)
- [filtros](evidence/step-10-1/demo-filtros.png)
- [light high](evidence/step-10-1/demo-light-high.png)
- [manutencoes detalhes 1440](evidence/step-10-1/demo-manutencoes-detalhes-1440.png)
- [manutencoes lista 1440](evidence/step-10-1/demo-manutencoes-lista-1440.png)
- [manutencoes lista 390](evidence/step-10-1/demo-manutencoes-lista-390.png)
- [manutencoes registro 1440](evidence/step-10-1/demo-manutencoes-registro-1440.png)
- [ocorrencias detalhes 1440](evidence/step-10-1/demo-ocorrencias-detalhes-1440.png)
- [ocorrencias lista 1440](evidence/step-10-1/demo-ocorrencias-lista-1440.png)
- [ocorrencias lista 390](evidence/step-10-1/demo-ocorrencias-lista-390.png)
- [ocorrencias registro 1440](evidence/step-10-1/demo-ocorrencias-registro-1440.png)
- [processamento](evidence/step-10-1/demo-processamento.png)
- [texto 200](evidence/step-10-1/demo-texto-200.png)
