import './carregar-ambiente';
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { criarAplicacao } from './bootstrap';
import { env } from './common/config/env.instance';

async function bootstrap(): Promise<void> {
  const app = await criarAplicacao();
  app.enableShutdownHooks();
  await app.listen(env.porta);
  new Logger('Bootstrap').log(`API ouvindo em http://localhost:${env.porta}/api/v1`);
}

bootstrap().catch((erro: unknown) => {
  // Ambiente invalido (validado na importacao de `env`) ou porta ocupada:
  // falha explicita no boot, sem subir meia aplicacao.
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  new Logger('Bootstrap').error(`nao foi possivel iniciar a API: ${mensagem}`);
  process.exitCode = 1;
});
