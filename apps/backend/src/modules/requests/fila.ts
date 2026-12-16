import { Prisma } from '@prisma/client';
import { lockRecurso } from '../../database/tenant-context';

/**
 * Fila FIFO pela `vw_fila_fifo` — NAO reimplemente a ordenacao.
 *
 * A view (migration `20260101000002_integridade`) ja carrega a regra:
 * `posicao_fifo` = `row_number() OVER (PARTITION BY tenant_id ORDER BY
 * data_recebimento ASC, solicitacao_id ASC)` sobre `fila_atendimento` com
 * `situacao = 'AGUARDANDO'`. Um `ORDER BY` de datas proprio aqui seria uma
 * segunda regra — a primeira a divergir do banco. Por isso a fila so e
 * lida/ordenada por este arquivo, e sempre com o tenant INTEIRO (ver abaixo).
 *
 * A view e filha de `fila_atendimento` (RLS FORCE): dentro de `withTenant` o
 * eixo de seguranca e o da tabela base. Mesmo assim o `tenant_id` vai
 * explicito — e FILTRO, nunca autoridade (a RLS continua valendo).
 *
 * ─── Por que o `IN` (lista de ids) nao serve (medido) ──────────────────────
 * `posicao_fifo` e relativa: depende de QUANTAS e QUAIS linhas do tenant estao
 * em `fila_atendimento` com `AGUARDANDO`. Lendo a view com `... AND
 * solicitacao_id IN (<a recem-aprovada>)`, a linha devolve `posicao_fifo = 1`
 * enquanto as outras duas estao na frente — e o e2e recebia `1, 1, 1`. A
 * verdade da ordem e `solicitacao_id`, `data_recebimento` e `posicao_fifo`
 * de TODAS as linhas do tenant; `lerFilaFifo` devolve exatamente isso.
 */

export interface LinhaDaFila {
  solicitacaoId: string;
  /** Posicao na `vw_fila_fifo` do tenant inteiro: a verdade da ordem FIFO. */
  posicaoNaFila: number;
  /** O que `fila_atendimento.posicao` guarda (o espelho, conferido por teste). */
  posicaoGravada: number;
  situacao: string;
}

interface LinhaCrua {
  solicitacao_id: string;
  posicao_fifo: bigint | number;
  posicao: number;
  situacao: string;
}

/**
 * A fila do tenant INTEIRA, na ordem da view. E a unica leitura da fila: a
 * `posicao_fifo` de uma linha so e verdadeira no retrato completo do tenant.
 */
export async function lerFilaFifo(
  tx: Prisma.TransactionClient,
  tenantId: string,
): Promise<LinhaDaFila[]> {
  const linhas = await tx.$queryRaw<LinhaCrua[]>(Prisma.sql`
    SELECT v.solicitacao_id, v.posicao_fifo, f.posicao, f.situacao
      FROM "vw_fila_fifo" v
      INNER JOIN "fila_atendimento" f
        ON f.tenant_id = v.tenant_id AND f.solicitacao_id = v.solicitacao_id
     WHERE v.tenant_id = ${tenantId}::uuid
     ORDER BY v.posicao_fifo`);
  return linhas.map((linha) => ({
    solicitacaoId: linha.solicitacao_id,
    // `row_number()` volta como bigint; o contrato devolve numero.
    posicaoNaFila: Number(linha.posicao_fifo),
    posicaoGravada: linha.posicao,
    situacao: linha.situacao,
  }));
}

/** Quantos contêineres estao `DISPONIVEL` no tenant — "estoque disponivel". */
export async function contarConteineresDisponiveis(
  tx: Prisma.TransactionClient,
  tenantId: string,
): Promise<number> {
  return tx.conteiner.count({ where: { tenantId, situacao: 'DISPONIVEL' } });
}

/**
 * Entra na fila e devolve a posicao da view para o pedido.
 *
 * Tudo numa transacao com advisory lock de recurso proprio (`lockRecurso`):
 * dois recepcionistas decidindo ao mesmo tempo nao podem calcular a posicao a
 * partir do mesmo retrato da view. A coluna `fila_atendimento.posicao` e
 * reescrita ESPELHANDO a `posicao_fifo` de toda a fila do tenant a cada
 * entrada — quem entra na frente empurra os demais, e a coluna nunca diverge
 * da view (o e2e compara as duas).
 *
 * Idempotente: um pedido que ja esta `AGUARDANDO` so e reposicionado, nunca
 * ganha segunda linha (o `@@unique(tenantId, solicitacaoId)` e a rede final).
 * O espelho usa `updateMany` de proposito: a escrita sempre sai, e o cache da
 * transacao (a view) e invalidado pela escrita.
 *
 * ─── Quando chamar (medido num e2e real) ───────────────────────────────────
 * Com a `solicitacao` AINDA `PENDENTE`. A view junta `solicitacao` com
 * `fila_atendimento`: depois do `UPDATE` do status, a leitura seguinte
 * devolve o retrato ANTERIOR (a ordem da entrada), e o valor devolvido pela
 * API deixa de bater com a `vw_fila_fifo`. Chamando antes do `UPDATE` do
 * status, a `fila_atendimento.posicao` e gravada a partir de um retrato
 * consistente e a `posicao_fifo` so passa a contar o pedido depois do COMMIT,
 * quando ele ja esta `EM_FILA` — exatamente quando ele entra na linha.
 */
export async function entrarNaFila(
  tx: Prisma.TransactionClient,
  tenantId: string,
  solicitacaoId: string,
): Promise<number> {
  await lockRecurso(tx, tenantId, 'fila');

  await tx.filaAtendimento.upsert({
    where: { tenantId_solicitacaoId: { tenantId, solicitacaoId } },
    create: { tenantId, solicitacaoId, posicao: 0, situacao: 'AGUARDANDO' },
    update: { situacao: 'AGUARDANDO' },
    select: { id: true },
  });

  for (const linha of await lerFilaFifo(tx, tenantId)) {
    await tx.filaAtendimento.updateMany({
      where: {
        tenantId,
        solicitacaoId: linha.solicitacaoId,
        posicao: { not: linha.posicaoNaFila },
      },
      data: { posicao: linha.posicaoNaFila },
    });
  }

  // A posicao devolvida e relida da view DEPOIS do espelho: e o numero que o
  // proximo leitor (o e2e ou a futura rota GET da fila) ve.
  const confirmada = await lerFilaFifo(tx, tenantId);
  const entrado = confirmada.find((linha) => linha.solicitacaoId === solicitacaoId);
  if (!entrado) {
    throw new Error('Fila sem a linha recém-criada.');
  }
  return entrado.posicaoNaFila;
}
