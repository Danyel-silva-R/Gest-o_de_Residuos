import { createHmac } from 'node:crypto';
import { IdentificadorDeSessao, TokenDeCsrf } from './assinatura';

describe('assinatura com os segredos do ambiente (B3)', () => {
  const sessao = new IdentificadorDeSessao('segredo-de-sessao-bem-longo');
  const csrf = new TokenDeCsrf('segredo-csrf-bem-longo-tambem');

  it('o cookie de sessao carrega o HMAC, nunca o identificador do armazem', () => {
    const id = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
    const valor = sessao.assinar(id);

    // Deterministico e diferente do valor interno (vazar o cookie nao vaza o id).
    expect(valor).toBe(
      createHmac('sha256', 'segredo-de-sessao-bem-longo').update(id).digest('base64url'),
    );
    expect(valor).not.toContain(id);
    expect(sessao.conferir(valor, id)).toBe(true);
  });

  it('outro segredo de sessao nao valida o cookie', () => {
    const id = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
    const intruso = new IdentificadorDeSessao('segredo-de-sessao-de-outro');

    expect(intruso.conferir(sessao.assinar(id), id)).toBe(false);
    expect(sessao.conferir('', id)).toBe(false);
    expect(sessao.conferir('lixo', id)).toBe(false);
    expect(sessao.conferir(undefined, id)).toBe(false);
  });

  it('cookie CSRF e um token opaco assinado, aceito so quando integro', () => {
    const primeiro = csrf.emitir();
    const segundo = csrf.emitir();

    // Uso unico: cada emissao e distinta.
    expect(primeiro).not.toBe(segundo);
    expect(csrf.conferir(primeiro)).toBe(true);
    expect(csrf.conferir(segundo)).toBe(true);
    expect(csrf.conferir(primeiro.slice(0, -1) + (primeiro.endsWith('a') ? 'b' : 'a'))).toBe(false);
    expect(csrf.conferir('')).toBe(false);
    expect(csrf.conferir(undefined)).toBe(false);
  });

  it('o token CSRF de outro segredo nao passa', () => {
    const intruso = new TokenDeCsrf('segredo-csrf-de-outro');
    expect(csrf.conferir(intruso.emitir())).toBe(false);
  });
});
