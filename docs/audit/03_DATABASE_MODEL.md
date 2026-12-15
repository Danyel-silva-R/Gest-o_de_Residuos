# 03 · Modelo de dados

**Resultado** — Não há modelo persistente recuperável da árvore auditada. O estado de qualquer banco externo é indeterminado. Não houve conexão ao banco. Um diagrama entidade-relacionamento introduziria relações sem evidência.

| Item | Evidência | Conclusão |
|---|---|---|
| Ferramentas | package.json:20,30,49 e package-lock.json nas entradas prisma e @prisma/client | CLI e cliente Prisma resolvidos em 6.19.3. O script prisma:gerar invoca prisma generate. |
| Esquema | [Inventário completo](01_BACKEND_AUDIT.md), eslint.config.mjs:7 | Não existem schema Prisma, datasource, provider de banco, entidades, enums ou modelos declarados. A exclusão de prisma no lint não comprova diretório existente. |
| Estrutura relacional | Mesmo inventário e src/app.module.ts:4–7 | Sem tabelas, chaves, cardinalidades, índices, nulabilidade, restrições, política de exclusão ou campos de organização verificáveis. |
| Evolução | .gitignore:13–16 e inventário | Sem migrations, seeds ou DDL rastreados. A regra *.sql pode ignorar novos arquivos de migração. Não há evidência de perda anterior. |
| Acesso | src/main.ts:5–10, src/app.module.ts:4–7 e src/health.module.ts:5–13 | Sem cliente instanciado, repositório, transação ou consulta. O objeto de saúde é calculado a cada chamada. |

## Intenção registrada no ambiente

As linhas 5–12 de .env.example separam três finalidades. Os comentários não comprovam concessões efetivas nem identificam, sozinhos, o banco em uso.

| Variável | Finalidade descrita | Evidência ainda necessária |
|---|---|---|
| DATABASE_URL | Operação da API sem contornar políticas por linha | Inicialização do cliente e privilégios efetivos limitados |
| MIGRATION_DATABASE_URL | Proprietário dedicado a migrations | Execução separada do processo web e histórico reproduzível |
| PLATFORM_DATABASE_URL | Administração global com possibilidade de contornar políticas por linha | Fronteira do módulo privilegiado, autorização e rastreabilidade |

## Recomendações para a próxima revisão

1. Confirmar provedor e obter esquema e histórico versionados. Conferir com git check-ignore se os arquivos de evolução esperados entram no Git sem incluir dumps.
2. Para cada modelo real, documentar escopo global ou municipal, identificador, campos obrigatórios, relações, unicidade, integridade entre organizações e ciclo de vida. Verificar esses itens também nas migrations.
3. Validar isolamento com dados sintéticos em ambiente apropriado conforme [cenários de segurança](04_MULTITENANT_SECURITY.md). Não deduzir DTOs HTTP diretamente das tabelas.
4. Liberar formulários dependentes de domínio somente quando os contratos definirem tipos, formatos, campos editáveis, opcionais e erros. Nenhum desses dados pode ser deduzido de /health.
