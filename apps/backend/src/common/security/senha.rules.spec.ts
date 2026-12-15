import { ehHashArgon2id, precisaRehash, senhaValida } from './senha.rules';

describe('regras de senha', () => {
  it('reconhece hash Argon2id', () => {
    expect(ehHashArgon2id('$argon2id$v=19$m=65536,t=3,p=1$c2FsdA$aGFzaA')).toBe(true);
    expect(ehHashArgon2id('$argon2i$v=19$m=65536,t=3,p=1$c2FsdA$aGFzaA')).toBe(false);
    expect(ehHashArgon2id('scrypt:abc:def')).toBe(false);
    expect(ehHashArgon2id(undefined)).toBe(false);
  });

  it('pede rehash quando o custo de memoria ficou abaixo do configurado', () => {
    expect(precisaRehash('$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaA', 65536)).toBe(true);
    expect(precisaRehash('$argon2id$v=19$m=65536,t=3,p=1$c2FsdA$aGFzaA', 65536)).toBe(false);
    expect(precisaRehash('formato-estranho', 65536)).toBe(true);
  });

  it('exige senha com 8+ caracteres, letra e numero', () => {
    expect(senhaValida('Senha@123')).toBe(true);
    expect(senhaValida('abc123')).toBe(false);
    expect(senhaValida('somentenum123')).toBe(true);
    expect(senhaValida('SomentEletras')).toBe(false);
    expect(senhaValida('a1'.repeat(70))).toBe(false);
  });
});
