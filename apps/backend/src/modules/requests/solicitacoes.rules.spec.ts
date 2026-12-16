import type { Prisma } from '@prisma/client';
import {
  competenciaDoProtocolo,
  formatarProtocolo,
  gerarProtocolo,
  maiorNumeroEmitido,
  recursoDoProtocolo,
  reiniciarContadoresDeProtocolo,
} from './solicitacoes.rules';
import { podeDecidir, podeEntrarNaFila, situacaoParaDecidir } from './solicitacoes.rules';

/**
 * Protocolo da solicitação: contador do processo com SEMENTE DO BANCO (E1).
 * O comportamento com banco real está em
 * `test/integracao/protocolo.integracao-spec.ts`.
 */
const TENANT = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f';
const OUTRO_TENANT = '1a1a1a1a-1a1a-4a1a-8a1a-1a1a1a1a1a1a';
const DATA = new Date(2026, 11, 16, 12);

const numeroDo = (protocolo: string) => Number(protocolo.slice(-6));

/** Transação falsa: registra a ordem e responde a semente (ou falha). */
function transacaoFalsa(semente: number | Error = 0) {
  const chamadas: string[] = [];
  const tx = {
    $executeRaw: async () => {
      chamadas.push('lock');
      return 1;
    },
    $queryRaw: async () => {
      chamadas.push('semente');
      if (semente instanceof Error) {
        throw semente;
      }
      return semente === 0 ? [] : [{ maior: `SOL-202612-${String(semente).padStart(6, '0')}` }];
    },
  } as unknown as Prisma.TransactionClient;
  return { tx, chamadas };
}

describe('regras do protocolo', () => {
  beforeEach(() => {
    reiniciarContadoresDeProtocolo();
  });

  it('competência é AAAAMM no fuso do servidor', () => {
    expect(competenciaDoProtocolo(new Date(2026, 0, 5))).toBe('202601');
    expect(competenciaDoProtocolo(new Date(2026, 11, 31, 23, 59))).toBe('202612');
  });

  it('o recurso do lock é próprio por competência (nunca a chave do contêiner)', () => {
    expect(recursoDoProtocolo('202612')).toBe('protocolo:202612');
    expect(recursoDoProtocolo('202612')).not.toBe(recursoDoProtocolo('202701'));
  });

  it('mantém o formato do banco (SOL-AAAAMM-NNNNNN)', () => {
    expect(formatarProtocolo('202612', 1)).toBe('SOL-202612-000001');
    expect(formatarProtocolo('202612', 42)).toBe('SOL-202612-000042');
    expect(formatarProtocolo('202612', 999999)).toMatch(/^SOL-\d{6}-\d{6}$/);
  });

  it('na primeira emissão trava ANTES de ler a semente, e devolve MAX+1', async () => {
    const { tx, chamadas } = transacaoFalsa(3);

    const protocolo = await gerarProtocolo(tx, TENANT, DATA);

    expect(chamadas).toEqual(['lock', 'semente']);
    expect(protocolo).toBe('SOL-202612-000004');
  });

  it('depois da semente, o contador do processo responde sem ler o banco', async () => {
    const primeira = transacaoFalsa(3);
    await gerarProtocolo(primeira.tx, TENANT, DATA);

    const segunda = transacaoFalsa(3);
    const protocolo = await gerarProtocolo(segunda.tx, TENANT, DATA);

    expect(protocolo).toBe('SOL-202612-000005');
    expect(segunda.chamadas).toEqual(['lock']);
  });

  it('a semente é por tenant: outro tenant não herda o número do primeiro', async () => {
    const doTenant = transacaoFalsa(9);
    const doOutro = transacaoFalsa(0);

    expect(numeroDo(await gerarProtocolo(doTenant.tx, TENANT, DATA))).toBe(10);
    expect(numeroDo(await gerarProtocolo(doOutro.tx, OUTRO_TENANT, DATA))).toBe(1);
  });

  it('leitura da semente falhando = fail-closed (erro, nunca número repetido)', async () => {
    const { tx } = transacaoFalsa(new Error('conexao caiu'));

    await expect(gerarProtocolo(tx, TENANT, DATA)).rejects.toThrow(/sequencia do protocolo/i);
  });

  it('protocolo gravado fora do formato falha em vez de chutar a semente', async () => {
    const tx = {
      $queryRaw: async () => [{ maior: 'SOL-202612-abc' }],
    } as unknown as Prisma.TransactionClient;

    await expect(maiorNumeroEmitido(tx, '202612')).rejects.toThrow(/formato inesperado/i);
  });
});

/**
 * Decide (aprovar/rejeitar) e entra na fila — ETAPAS.md 02:
 * "aprovar sem estoque resulta em EM_FILA" e "transição inválida não grava".
 */
describe('regras da decisão do recepcionista', () => {
  it('aprovar sem estoque entra na fila; com estoque vira APROVADA', () => {
    expect(situacaoParaDecidir(true, false)).toBe('EM_FILA');
    expect(situacaoParaDecidir(true, true)).toBe('APROVADA');
    expect(situacaoParaDecidir(false, true)).toBe('REJEITADA');
  });

  it('só o que está PENDENTE é decidido (o resto é 409)', () => {
    expect(podeDecidir('PENDENTE')).toBe(true);
    for (const situacao of [
      'APROVADA',
      'REJEITADA',
      'EM_FILA',
      'AGENDADA',
      'EM_ATENDIMENTO',
      'CONCLUIDA',
      'CANCELADA',
    ] as const) {
      expect([situacao, podeDecidir(situacao)]).toEqual([situacao, false]);
    }
  });

  it('APROVADA sem estoque é a única entrada na fila', () => {
    expect(podeEntrarNaFila('APROVADA')).toBe(true);
    for (const situacao of [
      'PENDENTE',
      'REJEITADA',
      'EM_FILA',
      'AGENDADA',
      'EM_ATENDIMENTO',
      'CONCLUIDA',
      'CANCELADA',
    ] as const) {
      expect([situacao, podeEntrarNaFila(situacao)]).toEqual([situacao, false]);
    }
  });
});
