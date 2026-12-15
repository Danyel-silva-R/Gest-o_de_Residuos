# 07 · Pendências e impedimentos

Prioridades propostas por dependência de entrega. P0 bloqueia fluxos com dados reais, P1 afeta integração e reprodução, P2 melhora manutenção. As ações abaixo não foram executadas.

| Prioridade | Evidência e impacto | Responsável sugerido e condição de saída |
|---|---|---|
| P0 | Só há GET /health (src/app.module.ts:4–7 e src/health.module.ts:3–14). Não há como consultar ou gravar solicitações. | Produto e back-end definem primeiro fluxo, transições permitidas, dados, erros e exemplos verificados por testes. |
| P0 | Identidade, sessão, seleção municipal e autorização sem implementação (.env.example:5–32 e src/main.ts:5–10). Não há base para menus ou rotas privadas. | Back-end e produto documentam acesso por operação, fonte do contexto e tratamento de expiração. Validar os casos de [isolamento](04_MULTITENANT_SECURITY.md). |
| P0 | Modelo, migrations e políticas não constam do [inventário](01_BACKEND_AUDIT.md). O script prisma:gerar em package.json:20 não fornece o esquema. | Back-end versiona modelo e evolução, verifica restrições e demonstra isolamento com duas organizações de teste. |
| P1 | .gitignore:13–16 ignora *.sql. Novas migrations SQL podem ficar fora do repositório. | Back-end confirma rastreamento dos arquivos esperados e mantém exclusão de dumps. Resolver antes da primeira migration SQL. |
| P1 | .env.example:1–3,19–20 sugere arquivo local e origens. src/main.ts:1–13 lê apenas APP_PORT e não habilita CORS explicitamente. Configuração externa desconhecida. | Infraestrutura e back-end definem injeção e validação de ambiente e demonstram acesso pelo navegador na origem prevista. |
| P1 | package.json:13 aponta para jest.integracao.config.js ausente. test/saude.e2e-spec.ts:9–15 repete o prefixo em vez de executar o bootstrap. Pode passar mesmo após divergência na inicialização. | Back-end alinha script e configuração, cobre inicialização real e verifica a exceção de health. Registrar resultado das suítes em ambiente preparado. |
| P1 | package.json:22–24 aceita Node >=20, mas package-lock.json:2425 em diante exige >=20.11 para CLI e :3820 exige ^20.19.0 ou ^22.13.0 ou >=24 para eslint-visitor-keys aninhado. | Equipe fixa versão compatível e confirma instalação reprodutível, lint, tipos, build e testes. Incompatibilidade potencial, sem falha executada. |
| P2 | README.md:1–2 não descreve execução. @nestjs/swagger consta em package.json:29 sem inicialização em src/main.ts. | Equipe documenta preparação, convenções HTTP, versionamento e fonte dos contratos. Swagger é uma opção. |
| P2 | .gitignore:8–11 e scripts/verificar_segredos.py:13–37,59–69 deixam cobertura limitada para novos pacotes e exemplos. | Equipe revisa exclusões e valida proteção de arquivos locais antes de adicionar configurações ao cliente. |

## Decisões que a equipe precisa registrar

- **Produto** — Como se relacionam município e organização? Quais consultas são públicas? Quem pode atuar em mais de uma organização e quais ações cada vínculo permite?
- **Back-end** — Como o cliente conhece a sessão, o contexto autorizado e suas mudanças? Como distinguir erro de campo, conflito e acesso recusado? Quais formatos de data e identificador são válidos?
- **Operação** — Quais origens serão usadas? Como provisionar organizações de teste e observar ações privilegiadas? Qual sinal indicará prontidão das dependências além da vida do processo?

A inexistência de contratos de domínio impede integração funcional. Planejamento visual e componentes genéricos podem avançar após aprovação sem inventar dados de negócio.
