import { ArmazemEmMemoria, RecuperacaoEmMemoria, SessaoEmMemoria } from './estado';

describe('armazem em memoria com TTL', () => {
  it('some com o item quando o TTL vence', () => {
    let agora = 1_000;
    const armazem = new ArmazemEmMemoria<{ expiraEm: Date }>(() => agora);
    armazem.definir('a', { expiraEm: new Date(2_000) });

    expect(armazem.obter('a')).not.toBeNull();
    agora = 2_000;
    expect(armazem.obter('a')).toBeNull();
    expect(armazem.identificadores()).toEqual([]);
  });
});

describe('sessao em memoria', () => {
  it('cria, le e revoga a sessao do usuario', async () => {
    const armazem = new SessaoEmMemoria();
    const sessao = await armazem.criar('usuario-1', 60_000);

    expect(sessao.id.length).toBeGreaterThanOrEqual(40);
    expect(await armazem.ler(sessao.id)).toMatchObject({ usuarioId: 'usuario-1' });

    await armazem.revogar(sessao.id);
    expect(await armazem.ler(sessao.id)).toBeNull();
  });

  it('revoga todas as sessoes do usuario (logout global na troca de senha)', async () => {
    const armazem = new SessaoEmMemoria();
    const primeira = await armazem.criar('usuario-1', 60_000);
    const segunda = await armazem.criar('usuario-1', 60_000);

    expect(await armazem.revogarDoUsuario('usuario-1')).toBe(2);
    expect(await armazem.ler(primeira.id)).toBeNull();
    expect(await armazem.ler(segunda.id)).toBeNull();
  });
});

describe('token de recuperacao de senha', () => {
  it('vale uma unica vez', async () => {
    const armazem = new RecuperacaoEmMemoria();
    const registro = await armazem.criar('usuario-1', 60_000);

    expect(await armazem.consumir(registro.token)).toMatchObject({ usuarioId: 'usuario-1' });
    expect(await armazem.consumir(registro.token)).toBeNull();
  });

  it('recusa token desconhecido e descarta o expirado', async () => {
    const armazem = new RecuperacaoEmMemoria();

    expect(await armazem.consumir('nao-existe')).toBeNull();
    const registro = await armazem.criar('usuario-1', 1);
    await new Promise((resolver) => setTimeout(resolver, 5));
    expect(await armazem.consumir(registro.token)).toBeNull();
  });
});
