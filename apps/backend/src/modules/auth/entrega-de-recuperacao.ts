import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Entrega do token de recuperacao sem provedor de e-mail (P-03 / C1).
 *
 * Regra dura: o token NUNCA sai por HTTP, em ambiente nenhum. Em `dev` (onde nao
 * existe e-mail) ele e escrito em `tmp/recuperacao/recuperacao-<hmac>.txt`:
 * quem esta na maquina le o arquivo como leria a caixa de entrada da pessoa.
 * O nome do arquivo e o HMAC do e-mail normalizado — o diretorio nunca lista
 * enderecos. Em `producao`/`homologacao`/`teste` nada e escrito: sem provedor,
 * o pedido de recuperacao so registra o prazo.
 */
export const ENTREGA_DE_RECUPERACAO = 'ENTREGA_DE_RECUPERACAO';

export interface EntregaDeRecuperacao {
  entregar(email: string, token: string, expiraEm: Date): Promise<void>;
  /** Chamada quando o token e consumido (ou invalidado): nada fica para tras. */
  descartar(email: string): void;
}

/** Nome do arquivo: HMAC do e-mail normalizado (o endereco nunca vira nome). */
export function nomeDoArquivoDeRecuperacao(
  segredo: string,
  email: string,
  destino = path.join(process.cwd(), 'tmp', 'recuperacao'),
): string {
  const hash = createHmac('sha256', segredo).update(email.trim().toLowerCase()).digest('hex');
  return path.join(destino, `recuperacao-${hash.slice(0, 32)}.txt`);
}

export class EntregaDeRecuperacaoEmArquivo implements EntregaDeRecuperacao {
  constructor(
    private readonly segredo: string,
    private readonly destino = path.join(process.cwd(), 'tmp', 'recuperacao'),
  ) {}

  private nomeDoArquivo(email: string): string {
    return nomeDoArquivoDeRecuperacao(this.segredo, email, this.destino);
  }

  async entregar(email: string, token: string, expiraEm: Date): Promise<void> {
    fs.mkdirSync(this.destino, { recursive: true, mode: 0o700 });
    const corpo = [
      `Para: ${email.trim().toLowerCase()}`,
      `Token: ${token}`,
      `Expira em: ${expiraEm.toISOString()}`,
      '',
      'Recuperacao de senha fora de producao (sem provedor de e-mail, P-03).',
      'O token vale uma vez e e apagado quando usado.',
      '',
    ].join('\n');
    fs.writeFileSync(this.nomeDoArquivo(email), corpo, { encoding: 'utf8', mode: 0o600 });
  }

  descartar(email: string): void {
    fs.rmSync(this.nomeDoArquivo(email), { force: true });
  }

  /** Usado pelos testes: esvazia o diretorio de entregas. */
  limpar(): void {
    if (!fs.existsSync(this.destino)) {
      return;
    }
    for (const arquivo of fs.readdirSync(this.destino)) {
      if (arquivo.startsWith('recuperacao-')) {
        fs.rmSync(path.join(this.destino, arquivo), { force: true });
      }
    }
  }
}

/**
 * Roteia pela configuracao viva: em `dev` escreve o arquivo, nos demais
 * ambientes nao entrega nada (producao exige provedor — DECISOES_PENDENTES).
 */
export class EntregaDeRecuperacaoPorAmbiente implements EntregaDeRecuperacao {
  constructor(private readonly ambiente: { appEnv: string; sessionSecret: string }) {}

  private entregaDeArquivo(): EntregaDeRecuperacaoEmArquivo {
    return new EntregaDeRecuperacaoEmArquivo(this.ambiente.sessionSecret);
  }

  async entregar(email: string, token: string, expiraEm: Date): Promise<void> {
    if (this.ambiente.appEnv !== 'dev') {
      return;
    }
    await this.entregaDeArquivo().entregar(email, token, expiraEm);
  }

  descartar(email: string): void {
    this.entregaDeArquivo().descartar(email);
  }
}
