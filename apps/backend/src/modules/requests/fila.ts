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
 * de TODAS as linhas do tenant.
 *
 * ─── Estados (G2) ─────────────────────────────────────────────────────────
 * `AGUARDANDO` e o unico valor que a view conta; `ATENDIDO` marca a saida da
 * fila (cancelamento, rejeicao de quem esperava, ou a alocacao que a
 * micro-tarefa 3 vai criar). A linha NAO e apagada: `fila_atendimento` guarda
 * quando o pedido entrou e quando saiu. E a view filtra por `AGUARDANDO`, logo
 * todo pedido que sai deixa a fila e deixa de empurrar os outros. `REJEITADA`
 * e `CANCELADA` NAO servem: falam do estado da SOLICITACAO, e um pedido pode
 * sair da fila continuando `APROVADA` (alocado).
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

export const SITUACAO_NA_FILA = 'AGUARDANDO';
export const SITUACAO_FORA_DA_FILA = 'ATENDIDO';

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

/** A posicao de UM pedido, lida da view (`null` se ele nao esta na fila). */
export async function posicaoNaView(
  tx: Prisma.TransactionClient,
  tenantId: string,
  solicitacaoId: string,
): Promise<number | null> {
  const [linha] = await tx.$queryRaw<{ posicao_fifo: number | null }[]>(Prisma.sql`
    SELECT v."posicao_fifo"::int AS "posicao_fifo"
      FROM "vw_fila_fifo" v
     WHERE v."tenant_id" = ${tenantId}::uuid
       AND v."solicitacao_id" = ${solicitacaoId}::uuid`);
  return linha?.posicao_fifo ?? null;
}

/**
 * Espelho de `fila_atendimento.posicao` — NAO USADO. Fica como registro do que
 * foi medido (ver "Nao existe espelho da posicao" no topo).
 *
 * Reescreve `fila_atendimento.posicao` para TODAS as linhas do tenant numa
 * unica instrucao (`UPDATE … FROM (SELECT row_number() …)`), e so nas que
 * mudaram de posicao. O `row_number()` le a MESMA tabela base da view, com a
 * mesma `PARTITION/ORDER`.
 *
 * O problema: rodando dentro da transacao da decisao, depois do `upsert` da
 * linha nova, ele ve o retrato ANTERIOR a esse `upsert` e grava `posicao`
 * 1,1,1,1 numa fila de 4 — enquanto a view, lida crua no mesmo instante, ja
 * contava 1,2,3,4 (tenant, pid e `read committed` conferidos). Rodar depois do
 * COMMIT fecharia a conta, mas parte a operacao em duas (E6). Nada chama esta
 * funcao: a posicao vem de `posicaoNaView`.
 *
 * `JOIN "organizacao"` (so `id`, nunca exposto no resultado) e INNER de
 * proposito: nao manteria o `FOR KEY SHARE` que o FK de `tenant_id` toma na
 * origem. `f.tenant_id = ${tenantId}` e FILTRO; a RLS continua valendo.
 */
export async function espelharFila(
  tx: Prisma.TransactionClient,
  tenantId: string,
): Promise<number> {
  // A ordem das instrucoes e explicita (WITH + UPDATE) de proposito: o
  // `row_number()` calcula a partir do retrato que a subconsulta ve agora, e
  // nao fica a merce do plano do `UPDATE ... FROM` juntar a linha que esta
  // sendo escrita.
  return tx.$executeRaw(Prisma.sql`
    WITH "na_fila" AS (
      SELECT f2."solicitacao_id",
             row_number() OVER (
               PARTITION BY s."tenant_id"
               ORDER BY s."data_recebimento" ASC, f2."solicitacao_id" ASC
             ) AS "posicao"
        FROM "fila_atendimento" f2
        JOIN "solicitacao" s
          ON s."tenant_id" = f2."tenant_id" AND s."id" = f2."solicitacao_id"
        JOIN "organizacao" o
          ON o."id" = f2."tenant_id"
       WHERE f2."situacao" = ${SITUACAO_NA_FILA}::varchar
         AND f2."tenant_id" = ${tenantId}::uuid
    )
    UPDATE "fila_atendimento" f
       SET "posicao" = w."posicao"
      FROM "na_fila" w
     WHERE f."tenant_id" = ${tenantId}::uuid
       AND f."situacao" = ${SITUACAO_NA_FILA}::varchar
       AND f."solicitacao_id" = w."solicitacao_id"
       AND f."posicao" IS DISTINCT FROM w."posicao"`);
}

/**
 * Entra na fila e devolve a posicao da view para o pedido. Idempotente: quem
 * ja esta `AGUARDANDO` continua com uma linha so (`@@unique(tenantId,
 * solicitacaoId)` e a rede final) e quem saiu (cancelado, rejeitado, alocado)
 * volta para o fim da fila pela regra do banco — a data de recebimento dele,
 * nao a hora em que voltou.
 *
 * Tudo numa transacao com advisory lock de recurso proprio (`lockRecurso`):
 * dois recepcionistas decidindo ao mesmo tempo nao podem calcular a posicao a
 * partir do mesmo retrato da view. O custo no banco e constante (um upsert,
 * um espelho, uma releitura), independente do tamanho da fila.
 *
 * ─── Quando chamar ─────────────────────────────────────────────────────────
 * DEPOIS do `UPDATE` que grava `EM_FILA`: a view so conta a linha quando a
 * solicitacao esta `EM_FILA` (ela junta `solicitacao` com `fila_atendimento`),
 * e a leitura seguinte desta mesma transacao ja ve o retrato novo.
 */
export async function entrarNaFila(
  tx: Prisma.TransactionClient,
  tenantId: string,
  solicitacaoId: string,
): Promise<number> {
  await lockRecurso(tx, tenantId, 'fila');

  // Quem foi alocado/rejeitado um dia e volta a esperar tem de voltar a
  // `AGUARDANDO`, senao a view nao o conta.
  await tx.filaAtendimento.upsert({
    where: { tenantId_solicitacaoId: { tenantId, solicitacaoId } },
    create: {
      tenantId,
      solicitacaoId,
      posicao: 0,
      situacao: SITUACAO_NA_FILA,
    },
    update: { situacao: SITUACAO_NA_FILA },
    select: { id: true },
  });

  const posicao = await posicaoNaView(tx, tenantId, solicitacaoId);
  if (posicao === null) {
    throw new Error('Fila sem a linha recém-criada.');
  }
  return posicao;
}

/**
 * Tira o pedido da fila (G2): a linha vira `ATENDIDO` e para de ocupar
 * posicao — a `vw_fila_fifo` filtra `AGUARDANDO`, entao o proximo sobe para
 * `posicao_fifo = 1`. Nao apaga a linha (a trilha de entrada e saida fica) e
 * e no-op para quem nao esta na fila.
 */
export async function sairDaFila(
  tx: Prisma.TransactionClient,
  tenantId: string,
  solicitacaoId: string,
): Promise<void> {
  const linha = await tx.filaAtendimento.findFirst({
    where: { tenantId, solicitacaoId },
    select: { id: true },
  });
  if (!linha) {
    return;
  }
  // Lock so quando ha algo a mudar: decidir um pedido que nunca entrou na fila
  // (o caminho comum de aprovar com estoque) nao serializa a organizacao.
  await lockRecurso(tx, tenantId, 'fila');
  // `posicao = 0` de proposito: esta transacao ainda vai gravar `EM_FILA` na
  // solicitacao, e um espelho antigo nao pode sobreviver a esse status.
  await tx.filaAtendimento.updateMany({
    where: { tenantId, solicitacaoId, situacao: SITUACAO_NA_FILA },
    data: { situacao: SITUACAO_FORA_DA_FILA },
  });
}
