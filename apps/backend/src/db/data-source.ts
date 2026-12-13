import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { env } from '../config/env';

/**
 * Fonte unica do TypeORM. Usada pela API (main.ts) e pelos comandos de migration
 * (npm run migration:*). Entidades entram em src/db/entidades/*.entidade.ts.
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: env().databaseUrl,
  entities: [__dirname + '/entidades/*.entidade.{ts,js}'],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  // Nunca true: o schema so muda por migration revisada.
  synchronize: false,
  migrationsRun: false,
  logging: false,
});

export type Origem = { obter(): DataSource };

export const origemPadrao: Origem = {
  obter: () => AppDataSource,
};
