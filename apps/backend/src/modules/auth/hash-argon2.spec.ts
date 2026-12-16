import { ehHashArgon2id } from '../../common/security/senha.rules';
import { HashArgon2 } from './hash-argon2';

const CUSTO = { memoriaKib: 19456, iteracoes: 2, paralelismo: 1 };

describe('hash de senha Argon2id', () => {
  const hash = new HashArgon2(CUSTO);

  it('gera hash no formato Argon2id v19 com o custo configurado', async () => {
    const senhaHasheada = await hash.gerar('Senha@123');

    expect(ehHashArgon2id(senhaHasheada)).toBe(true);
    expect(senhaHasheada).toContain('m=19456,t=2,p=1');
    expect(senhaHasheada).not.toContain('Senha@123');
  });

  it('confere a senha correta e nega a errada', async () => {
    const senhaHasheada = await hash.gerar('Senha@123');

    expect(await hash.conferir(senhaHasheada, 'Senha@123')).toBe(true);
    expect(await hash.conferir(senhaHasheada, 'senha@123')).toBe(false);
  });

  it('nega (sem estourar) hash corrompido', async () => {
    expect(await hash.conferir('nao-e-um-hash', 'Senha@123')).toBe(false);
  });
});
