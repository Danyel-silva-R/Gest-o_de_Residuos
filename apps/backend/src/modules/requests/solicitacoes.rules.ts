/**
 * Geração do protocolo da solicitação (formato do banco: SOL-AAAAMM-NNNNNN).
 *
 * ─── Causa raiz do protocolo duplicado (D1 da retomada), medida ─────────────
 * `app.gerar_protocolo` faz `MAX(...) + 1` sobre as linhas JÁ COMMITADAS:
 * duas solicitações em transações simultâneas leem o mesmo `MAX`, recebem o
 * mesmo `SOL-AAAAMM-NNNNNN` e o `UNIQUE (tenant_id, protocolo)` derruba a
 * segunda com 500.
 *
 * ─── Desenho ───────────────────────────────────────────────────────────────
 * Contador em memória por `(tenant, competência)` — rápido entre chamadas —
 * **semeado pelo banco na primeira emissão da chave**. A semente é o maior
 * número já emitido naquela competência DAQUELE tenant, lido com o `tx` de
 * `withTenant` (logo `app.tenant_id` aplicado e RLS valendo) e **depois** do
 * advisory lock, de chave própria (`recursoDoProtocolo`), para que outro
 * processo não reserve o mesmo número entre a leitura e a escrita. Se a
 * leitura falhar, a criação é recusada (fail-closed): melhor 500 do que um
 * número que pode colidir.
 */
import { Prisma, type SolicitacaoStatus } from '@prisma/client';
import { lockRecurso } from '../../database/tenant-context';

/** Prefixo do contrato (migration `20260101000002_integridade`: `SOL-<YYYYMM>-<6 dígitos>`). */
export const PREFIXO_DO_PROTOCOLO = 'SOL-';

export type Tx = Prisma.TransactionClient;

/**
 * Competência `AAAAMM` no fuso do servidor, igual ao `to_char(p_data, 'YYYYMM')`
 * da função do banco.
 */
export function competenciaDoProtocolo(data: Date): string {
  const ano = String(data.getFullYear());
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${ano}${mes}`;
}

/** Recurso do advisory lock: um por competência, dentro do tenant. */
export function recursoDoProtocolo(competencia: string): string {
  return `protocolo:${competencia}`;
}

export function formatarProtocolo(competencia: string, sequencia: number): string {
  return `${PREFIXO_DO_PROTOCOLO}${competencia}-${String(sequencia).padStart(6, '0')}`;
}

/** Prefixo sem escapes para o `LIKE` (o formato só tem letras, dígitos e hífen). */
function prefixoDaCompetencia(competencia: string): string {
  return `${PREFIXO_DO_PROTOCOLO}${competencia}-`;
}

/**
 * Maior número já emitido na competência, dentro do tenant da transação.
 * Compara por LARGURA e depois por texto (à direita o número, à esquerda o
 * prefixo): é a ordem numérica do sufixo, independente do tamanho.
 */
export async function maiorNumeroEmitido(tx: Tx, competencia: string): Promise<number> {
  const linhas = await tx.$queryRaw<{ maior: string | null }[]>`
    SELECT protocolo AS maior
      FROM solicitacao
     WHERE protocolo LIKE ${`${prefixoDaCompetencia(competencia)}%`}
     ORDER BY length(protocolo) DESC, protocolo DESC
     LIMIT 1`;
  const protocolo = linhas[0]?.maior ?? null;
  if (protocolo === null) {
    return 0;
  }
  const sufixo = protocolo.slice(prefixoDaCompetencia(competencia).length);
  const numero = Number.parseInt(sufixo, 10);
  if (!Number.isInteger(numero) || numero < 0) {
    // Formato inesperado na tabela: não chutar — a colisão seria pior.
    throw new Error('Protocolo gravado em formato inesperado.');
  }
  return numero;
}

/** Sequência do processo por `(tenant, competência)`. */
const SEQUENCIAS = new Map<string, number>();

/**
 * Costura de teste: o equivalente a um processo novo subir sem contador.
 * Em produção nada chama isto — só um restart zera o Map.
 */
export function reiniciarContadoresDeProtocolo(): void {
  SEQUENCIAS.clear();
}

/**
 * Reserva o próximo número da competência. O advisory lock é tomado primeiro
 * (chave própria) e o contador é avançado dentro da transação: um número
 * emitido nunca é emitido de novo, mesmo com duas conexões concorrentes.
 *
 * Na PRIMEIRA emissão da chave, a semente vem do banco (`maiorNumeroEmitido`);
 * nas seguintes, o Map responde sem consultar.
 */
async function reservarSequencia(tx: Tx, tenantId: string, competencia: string): Promise<number> {
  await lockRecurso(tx, tenantId, recursoDoProtocolo(competencia));
  const chave = `${tenantId}:${competencia}`;
  // DÍVIDA (D10): com mais de uma instância o contador precisa ser compartilhado
  // (o Map é por processo; o advisory lock serializa a emissão, mas a semente
  // só é lida uma vez por processo e competência).
  const atual = SEQUENCIAS.get(chave) ?? (await maiorNumeroEmitido(tx, competencia));
  const proxima = atual + 1;
  SEQUENCIAS.set(chave, proxima);
  return proxima;
}

/** Gera o próximo protocolo do tenant DENTRO da transação do handler. */
export async function gerarProtocolo(tx: Tx, tenantId: string, data: Date): Promise<string> {
  const competencia = competenciaDoProtocolo(data);
  let sequencia: number;
  try {
    sequencia = await reservarSequencia(tx, tenantId, competencia);
  } catch {
    // Fail-closed: sem semente confiável, não emita número.
    throw new Error('Nao foi possivel reservar a sequencia do protocolo.');
  }
  return formatarProtocolo(competencia, sequencia);
}

/**
 * Decisao do recepcionista (ETAPAS.md 02, PRODUTO.md P3): aprovar com estoque
 * leva a `APROVADA`; aprovar SEM estoque leva a `EM_FILA` — nunca a erro;
 * rejeitar leva a `REJEITADA` (o motivo e exigido pela borda e pelo CHECK).
 */
export function situacaoParaDecidir(
  aprovada: boolean,
  haEstoque: boolean,
): Extract<SolicitacaoStatus, 'APROVADA' | 'EM_FILA' | 'REJEITADA'> {
  if (!aprovada) {
    return 'REJEITADA';
  }
  return haEstoque ? 'APROVADA' : 'EM_FILA';
}

/**
 * So o que esta `PENDENTE` e decidido. Qualquer outra situacao responde 409 e
 * nao grava (API_HTTP.md E6): aprovar o ja aprovado ou rejeitar o que esta na
 * fila nao e uma transicao da tabela de estados.
 */
export function podeDecidir(situacao: SolicitacaoStatus): boolean {
  return situacao === 'PENDENTE';
}

/**
 * `APROVADA -> EM_FILA` sem estoque: a unica entrada na fila. `PENDENTE` nunca
 * entra direto — quem decide primeiro le com o contexto da transacao.
 */
export function podeEntrarNaFila(situacao: SolicitacaoStatus): boolean {
  return situacao === 'APROVADA';
}
