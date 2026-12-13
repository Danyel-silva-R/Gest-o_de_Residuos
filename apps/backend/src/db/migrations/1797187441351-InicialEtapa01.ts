import { MigrationInterface, QueryRunner } from 'typeorm';

export class InicialEtapa011797187441351 implements MigrationInterface {
  name = 'InicialEtapa011797187441351';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "usuario" ("id" uuid NOT NULL, "nome" character varying(160) NOT NULL, "email" character varying(160) NOT NULL, "senha_hash" character varying(255) NOT NULL, "telefone" character varying(20), "cpf" character varying(11), "situacao" character varying(20) NOT NULL DEFAULT 'ativo', "versao_sessao" integer NOT NULL DEFAULT '0', "ultimo_acesso_em" TIMESTAMP WITH TIME ZONE, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "atualizada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a56c58e5cabaa04fb2c98d2d7e2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "usuario_email_idx" ON "usuario" ("email") `);
    await queryRunner.query(
      `CREATE TABLE "organizacao" ("id" uuid NOT NULL, "nome" character varying(160) NOT NULL, "slug" character varying(80) NOT NULL, "descricao" text, "municipios" jsonb NOT NULL DEFAULT '[]', "fuso_horario" character varying(60) NOT NULL DEFAULT 'America/Sao_Paulo', "ativa" boolean NOT NULL DEFAULT true, "servico_publico" boolean NOT NULL DEFAULT true, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "atualizada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5b5045c7f2130a3a9522bdd5f90" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "organizacao_slug_idx" ON "organizacao" ("slug") `,
    );
    await queryRunner.query(`CREATE INDEX "organizacao_ativa_idx" ON "organizacao" ("ativa") `);
    await queryRunner.query(
      `CREATE TABLE "tentativa_login" ("id" uuid NOT NULL, "identificador" character varying(160) NOT NULL, "ip_hash" character varying(64) NOT NULL, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b9691cc97e36147a2138af68ab2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "tentativa_login_par_idx" ON "tentativa_login" ("identificador", "ip_hash", "criada_em") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sessao" ("id" uuid NOT NULL, "usuario_id" uuid NOT NULL, "token_hash" character varying(64) NOT NULL, "organizacao_id" uuid, "membro_id" uuid, "versao_usuario" integer NOT NULL, "versao_vinculo" integer, "ip_hash" character varying(64), "dispositivo_hash" character varying(64), "expira_em" TIMESTAMP WITH TIME ZONE NOT NULL, "revogada_em" TIMESTAMP WITH TIME ZONE, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6ad1833c3da79f1ea71a741a181" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "sessao_hash_idx" ON "sessao" ("token_hash") `);
    await queryRunner.query(`CREATE INDEX "sessao_usuario_idx" ON "sessao" ("usuario_id") `);
    await queryRunner.query(
      `CREATE TABLE "municipio" ("id" uuid NOT NULL, "codigo_ibge" character varying(7), "nome" character varying(120) NOT NULL, "uf" character varying(2) NOT NULL DEFAULT 'PA', "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "atualizada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_74346041a3332b7880d76c610f3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "municipio_codigo_ibge_idx" ON "municipio" ("codigo_ibge") WHERE "codigo_ibge" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "recuperacao_senha" ("id" uuid NOT NULL, "usuario_id" uuid NOT NULL, "token_hash" character varying(64) NOT NULL, "expira_em" TIMESTAMP WITH TIME ZONE NOT NULL, "usada_em" TIMESTAMP WITH TIME ZONE, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e9557819b62e46992dc472b0037" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "recuperacao_senha_hash_idx" ON "recuperacao_senha" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "csrf_token" ("id" uuid NOT NULL, "token_hash" character varying(64) NOT NULL, "sessao_id" uuid, "expira_em" TIMESTAMP WITH TIME ZONE NOT NULL, "usada_em" TIMESTAMP WITH TIME ZONE, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0202cb55ec4cb3f977333b309f2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "csrf_token_hash_idx" ON "csrf_token" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "membro_organizacao" ("organizacao_id" uuid NOT NULL, "id" uuid NOT NULL, "usuario_id" uuid NOT NULL, "papel" character varying(20) NOT NULL, "ativo" boolean NOT NULL DEFAULT true, "versao_vinculo" integer NOT NULL DEFAULT '1', "desativado_em" TIMESTAMP WITH TIME ZONE, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_253d34861f971d6f0df58555e56" PRIMARY KEY ("organizacao_id", "id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "configuracao_organizacao" ("organizacao_id" uuid NOT NULL, "telefone" character varying(20), "email" character varying(160), "horario_atendimento" character varying(160), "prazo_dias" character varying(4) NOT NULL DEFAULT '2', "prorrogacao_dias" character varying(4) NOT NULL DEFAULT '1', "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "atualizada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_33e7d328dfc612451079beca76b" PRIMARY KEY ("organizacao_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "bairro" ("organizacao_id" uuid NOT NULL, "id" uuid NOT NULL, "nome" character varying(120) NOT NULL, "slug" character varying(120) NOT NULL, "ativo" boolean NOT NULL DEFAULT true, "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "bairro_organizacao_slug_uq" UNIQUE ("organizacao_id", "slug"), CONSTRAINT "PK_3b661960171968e5d048b6de753" PRIMARY KEY ("organizacao_id", "id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessao" ADD CONSTRAINT "FK_1cb0c54bad0f29a2d6f978207e6" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "recuperacao_senha" ADD CONSTRAINT "FK_540c6ca4c005c62085705fb5124" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "membro_organizacao" ADD CONSTRAINT "FK_17fce5fe1019c274b3b18258354" FOREIGN KEY ("organizacao_id") REFERENCES "organizacao"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "membro_organizacao" ADD CONSTRAINT "FK_fe838c5c4b9089c3c7b3704b96c" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "configuracao_organizacao" ADD CONSTRAINT "FK_33e7d328dfc612451079beca76b" FOREIGN KEY ("organizacao_id") REFERENCES "organizacao"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bairro" ADD CONSTRAINT "FK_ac3b73cc681efeeb268f24cf30d" FOREIGN KEY ("organizacao_id") REFERENCES "organizacao"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bairro" DROP CONSTRAINT "FK_ac3b73cc681efeeb268f24cf30d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "configuracao_organizacao" DROP CONSTRAINT "FK_33e7d328dfc612451079beca76b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "membro_organizacao" DROP CONSTRAINT "FK_fe838c5c4b9089c3c7b3704b96c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "membro_organizacao" DROP CONSTRAINT "FK_17fce5fe1019c274b3b18258354"`,
    );
    await queryRunner.query(
      `ALTER TABLE "recuperacao_senha" DROP CONSTRAINT "FK_540c6ca4c005c62085705fb5124"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessao" DROP CONSTRAINT "FK_1cb0c54bad0f29a2d6f978207e6"`,
    );
    await queryRunner.query(`DROP TABLE "bairro"`);
    await queryRunner.query(`DROP TABLE "configuracao_organizacao"`);
    await queryRunner.query(`DROP TABLE "membro_organizacao"`);
    await queryRunner.query(`DROP INDEX "public"."csrf_token_hash_idx"`);
    await queryRunner.query(`DROP TABLE "csrf_token"`);
    await queryRunner.query(`DROP INDEX "public"."recuperacao_senha_hash_idx"`);
    await queryRunner.query(`DROP TABLE "recuperacao_senha"`);
    await queryRunner.query(`DROP INDEX "public"."municipio_codigo_ibge_idx"`);
    await queryRunner.query(`DROP TABLE "municipio"`);
    await queryRunner.query(`DROP INDEX "public"."sessao_usuario_idx"`);
    await queryRunner.query(`DROP INDEX "public"."sessao_hash_idx"`);
    await queryRunner.query(`DROP TABLE "sessao"`);
    await queryRunner.query(`DROP INDEX "public"."tentativa_login_par_idx"`);
    await queryRunner.query(`DROP TABLE "tentativa_login"`);
    await queryRunner.query(`DROP INDEX "public"."organizacao_ativa_idx"`);
    await queryRunner.query(`DROP INDEX "public"."organizacao_slug_idx"`);
    await queryRunner.query(`DROP TABLE "organizacao"`);
    await queryRunner.query(`DROP INDEX "public"."usuario_email_idx"`);
    await queryRunner.query(`DROP TABLE "usuario"`);
  }
}
