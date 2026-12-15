# 01 · Auditoria do back-end

**Parecer em 14/12/2026** — A base NestJS expõe uma verificação de vida do processo. Ainda não há fluxo municipal integrável. A primeira decisão para as interfaces é como o servidor estabelecerá identidade, município e permissões.

## Escopo e método

Leitura estática dos 19 arquivos rastreados na main, commit `48f979a`, com árvore de trabalho inicialmente limpa. A referência local origin/main aponta para esse commit. origin/etapa-01 (`96d92a8`) tem a mesma árvore Git. Sem consulta ao remoto ou a ambientes implantados. Não havia node_modules local. Não foram executados build, testes, instalação, migrations ou consultas ao banco. Resultados esperados dos testes não comprovam execução.

Nos oito documentos, caminhos curtos partem de `apps/backend/`. As linhas se referem a esse commit. Para conferir as ausências citadas, use `git ls-tree -r --name-only 48f979a` e o grafo completo abaixo. Uma ausência vale para este recorte, sem inferência sobre trabalho externo.

| Inventário completo | Evidência e finalidade |
|---|---|
| Raiz | README.md:1–2 só identifica o sistema. LICENSE:1 indica MIT. .gitattributes:1–2 define text=auto. Sem manifesto raiz, interface, pipeline ou manual operacional rastreado. |
| Aplicação | src/main.ts, src/app.module.ts, src/health.module.ts. Únicos fontes de execução. |
| Pacote | package.json, package-lock.json, nest-cli.json, tsconfig.json, tsconfig.build.json. Um pacote npm privado 0.2.0. |
| Ambiente e qualidade | .env.example, .gitignore, .prettierignore, .prettierrc.json, eslint.config.mjs, scripts/verificar_segredos.py. |
| Testes | test/jest-e2e.json e test/saude.e2e-spec.ts. |

## Caminho da requisição

1. `src/main.ts:1–13` importa reflect-metadata, cria AppModule, define prefixo api/v1 com exceção health e escuta Number(process.env.APP_PORT ?? 3001). Não há validação da porta nem carregamento explícito de dotenv.
2. `src/app.module.ts:4–7` importa somente HealthModule. `src/health.module.ts:3–14` registra HealthController local ao arquivo. O método verificar devolve diretamente um objeto calculado em memória. [Contrato e limites](02_API_CONTRACTS.md).
3. Não há providers próprios, services, repositories, DTOs, pipes, middleware próprio, interceptadores, guards, filtros personalizados, configuração Swagger, chamadas externas ou tarefas em segundo plano nesse grafo. Nenhuma regra de resíduos é executada. O tratamento HTTP fica a cargo do framework. [Persistência](03_DATABASE_MODEL.md) e [segurança](04_MULTITENANT_SECURITY.md).

## Dependências

Comparação de package.json:22–55 com package-lock.json (lockfileVersion 3, raiz packages[""] e chaves node_modules de cada pacote). As 27 faixas diretas coincidem nos manifestos. A tabela mostra resolução do lock, sem presumir instalação ou uso.

| Execução | Declarada | Resolvida |
|---|---|---|
| @nestjs/common, @nestjs/core, @nestjs/platform-express | ^11.1.6 | 11.2.12 |
| @nestjs/swagger | ^11.2.0 | 11.4.8 |
| @prisma/client | ^6.16.2 | 6.19.3 |
| argon2 | ^0.45.3 | 0.45.3 |
| cookie-parser | ^1.4.7 | 1.4.7 |
| dotenv | ^18.0.10 | 18.0.10 |
| reflect-metadata | ^0.2.2 | 0.2.2 |
| zod | ^4.6.7 | 4.6.7 |

| Desenvolvimento | Declarada | Resolvida |
|---|---|---|
| @nestjs/cli | ^11.0.10 | 11.0.24 |
| @nestjs/schematics | ^11.0.7 | 11.1.0 |
| @nestjs/testing | ^11.1.6 | 11.2.12 |
| @types/cookie-parser | ^1.4.10 | 1.4.10 |
| @types/jest | ^30.0.0 | 30.0.0 |
| @types/node | ^24.19.5 | 24.19.5 |
| @types/supertest | ^7.2.1 | 7.2.1 |
| eslint | ^9.39.5 | 9.39.5 |
| eslint-config-prettier | ^10.2.0 | 10.2.0 |
| jest | ^30.5.2 | 30.5.2 |
| prettier | ^3.10.2 | 3.10.3 |
| prisma | ^6.16.2 | 6.19.3 |
| supertest | ^7.3.2 | 7.3.2 |
| ts-jest | ^29.4.15 | 29.4.15 |
| tsx | ^4.23.16 | 4.23.16 |
| typescript | ~5.9.3 | 5.9.3 |
| typescript-eslint | ^8.75.0 | 8.75.0 |

## Convenções e operação

- Node >=20 declarado. A CLI exige >=20.11 e uma dependência de lint restringe ainda mais a versão (package-lock.json:2425 em diante e :3820). Ver [pendências](07_PENDING_ISSUES.md).
- tsconfig.json:2–20 define ES2022, CommonJS, strict, noUncheckedIndexedAccess, noImplicitOverride, decorators e metadados. tsconfig.build.json:2–8 e nest-cli.json:4–8 compilam src para dist, excluem testes e limpam a saída. package.json:6–20 inclui dev com watch, build, start de dist/main.js, typecheck, testes, cobertura, lint, formatação, inspeção de segredos e geração Prisma.
- eslint.config.mjs:5–29 proíbe any explícito, promessas sem tratamento, console e variáveis não usadas com exceção para prefixo _. .prettierrc.json:2–5 usa aspas simples, vírgula final, largura 100 e LF. .prettierignore:1–4 exclui dependências, saída, cobertura e lock. Nomes misturam classes em inglês e método em português (health.module.ts:4–6). Amostra pequena para inferir padrão de domínio.
- .env.example:2–38 reúne ambiente, porta, conexões, sessão, CSRF, CORS, limites de login, recuperação, Argon2, worker e log. Só APP_PORT aparece no código. .gitignore:8–16 protege arquivos locais de ambiente e dumps dentro do pacote, inclusive ignora *.sql. A exceção permite .env.example.
- test/jest-e2e.json:2–8 usa ts-jest em Node com limite de 30 s. test/saude.e2e-spec.ts:9–30 inicializa AppModule, replica o prefixo, encerra a aplicação e verifica sucesso e caminho desconhecido. Não exercita o bootstrap real. Sem suítes unitárias ou de integração separadas. O script test:integracao aponta para configuração ausente.

Consulte a [matriz](05_FEATURE_MATRIX.md), a [proposta de interface](06_FRONTEND_ARCHITECTURE.md) e o [plano por dependências](08_IMPLEMENTATION_PLAN.md).
