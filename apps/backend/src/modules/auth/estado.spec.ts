import { TentativasEmMemoria } from './estado';

/**
 * C5: o armazem de tentativas nao pode crescer sem limite. Um atacante que
 * rotaciona e-mails enche o mapa; uma entrada vencida tem que sair sozinha.
 */
describe('TentativasEmMemoria (C5)', () => {
  const JANELA = 5 * 60_000;
  const agora = new Date('2026-01-01T12:00:00.000Z');
  const depois = (ms: number) => new Date(agora.getTime() + ms);

  it('descarta a entrada quando a ultima falha sai da janela', async () => {
    let relogio = agora.getTime();
    const armazem = new TentativasEmMemoria(() => relogio);
    await armazem.registrarFalha(['a@exemplo.com'], agora, JANELA);
    expect(await armazem.ler('a@exemplo.com')).not.toBeNull();

    relogio = depois(JANELA + 1).getTime();
    expect(await armazem.ler('a@exemplo.com')).toBeNull();
    expect(armazem.tamanho).toBe(0);
  });

  it('mantem a entrada viva enquanto houver falha recente', async () => {
    let relogio = agora.getTime();
    const armazem = new TentativasEmMemoria(() => relogio);
    await armazem.registrarFalha(['b@exemplo.com'], agora, JANELA);
    await armazem.registrarFalha(['b@exemplo.com'], depois(JANELA - 1), JANELA);

    // Uma falha ainda dentro da janela mantem a entrada viva.
    relogio = depois(JANELA + 1).getTime();
    const registro = await armazem.ler('b@exemplo.com');
    expect(registro?.falhas).toHaveLength(1);

    // Nenhuma recente: a entrada sai do mapa.
    relogio = depois(JANELA * 2 + 10).getTime();
    expect(await armazem.ler('b@exemplo.com')).toBeNull();
    expect(armazem.tamanho).toBe(0);
  });

  it('nao passa do teto de entradas (descarta a mais antiga)', async () => {
    let relogio = agora.getTime();
    const armazem = new TentativasEmMemoria(() => relogio, 3);

    for (const chave of ['t1', 't2', 't3', 't4']) {
      await armazem.registrarFalha([chave], new Date(relogio), JANELA);
      relogio += 1;
    }

    expect(armazem.tamanho).toBe(3);
    // A primeira a entrar foi a primeira a sair; as recentes continuam.
    expect(await armazem.ler('t1')).toBeNull();
    expect(await armazem.ler('t4')).not.toBeNull();
  });

  it('purgar remove as vencidas e o mapa volta a crescer do zero', async () => {
    let relogio = agora.getTime();
    const armazem = new TentativasEmMemoria(() => relogio, 1_000);

    // 50 chaves: o teto as poda durante a escrita.
    relogio = agora.getTime();
    for (let indice = 0; indice < 50; indice += 1) {
      await armazem.registrarFalha([`chave-${indice}`], new Date(relogio), JANELA);
    }
    expect(armazem.tamanho).toBeLessThanOrEqual(1_000);

    // Entradas vencidas somem na purga (sem depender de nova escrita).
    relogio = depois(JANELA * 2).getTime();
    expect(armazem.purgar()).toBeGreaterThan(0);
    expect(armazem.tamanho).toBe(0);

    // E o mapa continua utilizavel depois da purga.
    await armazem.registrarFalha(['nova'], new Date(relogio), JANELA);
    expect(await armazem.ler('nova')).not.toBeNull();
  });

  it('limpar apaga uma chave e purgar em memoria vazia devolve 0', async () => {
    const armazem = new TentativasEmMemoria(() => agora.getTime());
    await armazem.registrarFalha(['x', 'y'], agora, JANELA);
    await armazem.limpar('x');
    expect(await armazem.ler('x')).toBeNull();
    expect(armazem.purgar()).toBe(0);
  });
});
