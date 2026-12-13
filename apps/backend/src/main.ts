import 'reflect-metadata';
import 'dotenv/config';
import { criarApp } from './app';
import { carregarEnv } from './config/env';
import { logger } from './config/logger';
import { AppDataSource } from './db/data-source';

/**
 * Subida da API: valida ambiente, conecta no banco e escuta na porta.
 * A rota /api/v1/saude funciona sem banco (criarApp nao depende do DataSource).
 */
async function iniciar(): Promise<void> {
  const ambiente = carregarEnv();
  const app = criarApp(ambiente);

  try {
    await AppDataSource.initialize();
    logger().info({ banco: 'ok' }, 'conexao com o banco estabelecida');
  } catch (erro) {
    logger().error({ erro: (erro as Error).message }, 'falha ao conectar no banco; encerrando');
    process.exit(1);
  }

  const servidor = app.listen(ambiente.porta, () => {
    logger().info({ porta: ambiente.porta, ambiente: ambiente.appEnv }, 'API no ar');
  });

  const encerrar = async (sinal: string) => {
    logger().info({ sinal }, 'encerrando');
    servidor.close(async () => {
      if (AppDataSource.isInitialized) {
        await AppDataSource.destroy();
      }
      process.exit(0);
    });
  };
  process.on('SIGINT', () => void encerrar('SIGINT'));
  process.on('SIGTERM', () => void encerrar('SIGTERM'));
}

iniciar().catch((erro: unknown) => {
  logger().fatal({ erro: erro instanceof Error ? erro.message : String(erro) }, 'nao subiu');
  process.exit(1);
});
