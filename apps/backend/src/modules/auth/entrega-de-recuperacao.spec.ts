import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EntregaDeRecuperacaoEmArquivo } from './entrega-de-recuperacao';

/**
 * Entrega do token de recuperacao sem provedor de e-mail (P-03).
 *
 * Regra dura (C1): o token NUNCA sai por HTTP, em ambiente nenhum. Em `dev` ele
 * e escrito em `tmp/recuperacao-<hmac do e-mail>.txt` (lido por quem esta na
 * maquina, como um e-mail seria lido pela pessoa) e o nome do arquivo nao
 * revela o e-mail. Teste da propria entrega, sem subir a aplicacao.
 */
describe('entrega do token de recuperacao fora de producao (C1)', () => {
  const raiz = path.join(__dirname, '..', '..', '..', 'tmp-teste');
  const destino = path.join(raiz, 'recuperacao');
  const segredo = 'segredo-de-teste-para-o-nome-do-arquivo';
  const entrega = new EntregaDeRecuperacaoEmArquivo(segredo, destino);

  beforeEach(() => {
    entrega.limpar();
  });

  afterAll(() => {
    entrega.limpar();
  });

  it('escreve o token num arquivo cujo nome e o HMAC do e-mail', async () => {
    const email = '  Vitima@Exemplo.com ';
    const token = 'token-de-recuperacao-123';

    await entrega.entregar(email, token, new Date('2026-01-01T00:00:00.000Z'));

    const esperado = createHmac('sha256', segredo)
      .update('vitima@exemplo.com')
      .digest('hex')
      .slice(0, 32);
    const arquivo = path.join(destino, `recuperacao-${esperado}.txt`);
    expect(fs.existsSync(arquivo)).toBe(true);
    // O e-mail normalizado nunca aparece no nome do arquivo.
    expect(fs.readdirSync(destino).join(',')).not.toContain('vitima');
    expect(fs.readFileSync(arquivo, 'utf8')).toContain(token);
  });

  it('apaga o arquivo quando o token e consumido', async () => {
    const email = 'descartavel@exemplo.com';

    await entrega.entregar(email, 'token-para-apagar', new Date());
    entrega.descartar(email);

    expect(fs.readdirSync(destino)).toEqual([]);
  });
});
