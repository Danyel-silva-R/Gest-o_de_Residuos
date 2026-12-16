import { Injectable } from '@nestjs/common';
import { Prisma, type SolicitacaoStatus } from '@prisma/client';
import { Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { TenantContexto } from '../../common/tenant/scope.rules';
import { withTenant } from '../../database/tenant-context';
import { contarConteineresDisponiveis, entrarNaFila, sairDaFila } from './fila';
import type { DadosAprovacao, DadosRejeicao } from './solicitacoes.dto';
import { podeDecidir, situacaoParaDecidir } from './solicitacoes.rules';
import type {
  AutorDaSolicitacao,
  SolicitacaoDetalhe,
  SolicitacaoView,
} from './solicitacoes.service';

/** Devolvido por `approve`/`reject`: a solicitacao e a posicao na `vw_fila_fifo`. */
export interface DecisaoRegistrada extends SolicitacaoDetalhe {
  /** `null` fora da fila (`APROVADA` ou `REJEITADA`). */
  posicaoNaFila: number | null;
}

const CAMPOS_DA_SOLICITACAO = {
  id: true,
  tenantId: true,
  protocolo: true,
  descricao: true,
  status: true,
  dataRecebimento: true,
  criadoEm: true,
  atualizadoEm: true,
  bairro: { select: { id: true, nome: true } },
  endereco: { select: { logradouro: true, numero: true, complemento: true } },
} satisfies Prisma.SolicitacaoSelect;

type SolicitacaoSelecionada = Prisma.SolicitacaoGetPayload<{
  select: typeof CAMPOS_DA_SOLICITACAO;
}>;

/**
 * Decisao do recepcionista sobre o pedido do tenant do vinculo — API_HTTP.md E4.
 *
 * `approve` e `reject` sao ROTAS NOMEADAS (E6): o status de destino nunca vem
 * do corpo. Aprovar le o estoque DENTRO da transacao e decide entre `APROVADA`
 * e `EM_FILA`; rejeitar exige motivo. Toda transicao grava o
 * `historico_solicitacao` e a `auditoria` na MESMA transacao do status.
 *
 * Sem estoque NAO e erro: o pedido entra na fila pela `vw_fila_fifo`
 * (`fila.ts`). A alocacao do conteiner e da micro-tarefa 3 — aqui nenhuma
 * `alocacao` e criada.
 */
@Injectable()
export class DecisoesService {
  constructor(private readonly prisma: PrismaService) {}

  /** `POST /organizations/{id}/requests/{requestId}/approve`. */
  async aprovar(
    ctx: TenantContexto,
    solicitacaoId: string,
    dados: DadosAprovacao,
    autor: Omit<AutorDaSolicitacao, 'usuarioId'>,
  ): Promise<DecisaoRegistrada> {
    return this.decidir(ctx, solicitacaoId, 'APROVAR', dados.comentario, autor);
  }

  /** `POST /organizations/{id}/requests/{requestId}/reject`. */
  async rejeitar(
    ctx: TenantContexto,
    solicitacaoId: string,
    dados: DadosRejeicao,
    autor: Omit<AutorDaSolicitacao, 'usuarioId'>,
  ): Promise<DecisaoRegistrada> {
    return this.decidir(ctx, solicitacaoId, 'REJEITAR', dados.motivo, autor);
  }

  /**
   * Fail-closed: o tenant vem do vinculo (`ctx`), nunca da URL ou do corpo. A
   * RLS tambem barra, mas aqui e o lugar de recusar sem consultar.
   */
  private async decidir(
    ctx: TenantContexto,
    solicitacaoId: string,
    decisao: 'APROVAR' | 'REJEITAR',
    observacao: string | undefined,
    autor: Omit<AutorDaSolicitacao, 'usuarioId'>,
  ): Promise<DecisaoRegistrada> {
    const tenantId = ctx.tenantId;
    const usuarioId = ctx.userId;
    if (!tenantId || !usuarioId) {
      throw Erros.proibido();
    }

    const decidida = await withTenant(
      this.prisma,
      { tenantId, userId: usuarioId, scope: 'staff' },
      async (tx) => {
        const atual = await tx.solicitacao.findFirst({
          where: { id: solicitacaoId },
          select: { id: true, status: true },
        });
        // Inexistente OU de outra organizacao: o mesmo 404 (API_HTTP.md E6).
        if (!atual) {
          throw Erros.naoEncontrado('Solicitacao nao encontrada.');
        }
        if (!podeDecidir(atual.status)) {
          throw Erros.transicaoInvalida(
            `Solicitacao nao pode ser decidida (situacao ${atual.status}).`,
          );
        }

        const haEstoque =
          decisao === 'APROVAR' && (await contarConteineresDisponiveis(tx, tenantId)) > 0;
        const proximaSituacao = situacaoParaDecidir(decisao === 'APROVAR', haEstoque);
        const agora = new Date();
        let posicaoNaFila: number | null = null;

        const alterada = await tx.solicitacao.updateMany({
          where: { tenantId, id: solicitacaoId, status: atual.status },
          data: {
            status: proximaSituacao,
            analisadoEm: agora,
            ...(proximaSituacao === 'REJEITADA'
              ? { rejeicaoMotivo: observacao ?? null }
              : { aprovadoEm: agora }),
          },
        });
        if (alterada.count !== 1) {
          // Alguem decidiu entre a leitura e a escrita (de outra instancia): a
          // transacao inteira cai, sem historico orfao.
          throw Erros.transicaoInvalida('Solicitacao ja foi decidida por outra operacao.');
        }

        // Fila (G1/G2), sempre DEPOIS do status — a view so conta `EM_FILA` e a
        // leitura seguinte desta transacao ja ve o retrato novo (`READ
        // COMMITTED` por statement; ver `fila.ts`). Quem entra recebe a posicao
        // da view; quem sai (rejeitado, ou aprovado com estoque depois de ter
        // esperado) tem a linha marcada `ATENDIDO`, e o proximo sobe.
        if (proximaSituacao === 'EM_FILA') {
          posicaoNaFila = await entrarNaFila(tx, tenantId, solicitacaoId);
        } else {
          await sairDaFila(tx, tenantId, solicitacaoId);
        }

        await tx.historicoSolicitacao.create({
          data: {
            tenantId,
            solicitacaoId,
            statusAnterior: atual.status,
            statusNovo: proximaSituacao,
            autorId: usuarioId,
            comentario:
              proximaSituacao === 'REJEITADA'
                ? `Solicitacao rejeitada: ${observacao ?? ''}`.trim()
                : (observacao ?? comentarioDaAprovacao(proximaSituacao)),
          },
          select: { id: true },
        });

        await tx.auditoria.create({
          data: {
            tenantId,
            usuarioId,
            acao:
              proximaSituacao === 'REJEITADA' ? 'SOLICITACAO_REJEITADA' : 'SOLICITACAO_APROVADA',
            entidade: 'solicitacao',
            entidadeId: solicitacaoId,
            // O motivo da rejeicao e decisao do servidor publico, nao dado
            // pessoal: fica na trilha. Nada do cidadao (e-mail, endereco) entra.
            dados: {
              situacaoAnterior: atual.status,
              situacaoNova: proximaSituacao,
              ...(proximaSituacao === 'REJEITADA' ? { rejeicaoMotivo: observacao ?? null } : {}),
              ...(posicaoNaFila ? { posicaoNaFila } : {}),
            },
            ip: autor.ip,
            userAgent: autor.userAgent,
          },
          select: { id: true },
        });

        const linha = await tx.solicitacao.findFirstOrThrow({
          where: { id: solicitacaoId },
          select: CAMPOS_DA_SOLICITACAO,
        });
        const detalhe = await this.detalhar(tx, linha);
        return { ...detalhe, posicaoNaFila };
      },
    );

    return decidida;
  }

  private async detalhar(
    tx: Prisma.TransactionClient,
    linha: SolicitacaoSelecionada,
  ): Promise<SolicitacaoDetalhe> {
    const historico = await tx.historicoSolicitacao.findMany({
      where: { solicitacaoId: linha.id },
      orderBy: [{ dataRegistro: 'asc' }, { id: 'asc' }],
      select: { statusAnterior: true, statusNovo: true, comentario: true, dataRegistro: true },
    });
    const view: SolicitacaoView = {
      id: linha.id,
      protocolo: linha.protocolo,
      organizationId: linha.tenantId,
      bairro: linha.bairro,
      endereco: linha.endereco,
      descricao: linha.descricao,
      situacao: linha.status,
      dataRecebimento: linha.dataRecebimento.toISOString(),
      criadoEm: linha.criadoEm.toISOString(),
      atualizadoEm: linha.atualizadoEm.toISOString(),
    };
    return {
      ...view,
      historico: historico.map((item) => ({
        statusAnterior: item.statusAnterior,
        statusNovo: item.statusNovo,
        comentario: item.comentario,
        dataRegistro: item.dataRegistro.toISOString(),
      })),
    };
  }
}

/** Comentario padrao do historico quando o recepcionista nao escreveu nada. */
function comentarioDaAprovacao(situacao: SolicitacaoStatus): string {
  return situacao === 'EM_FILA'
    ? 'Solicitacao aprovada sem contêiner disponivel: aguardando na fila FIFO.'
    : 'Solicitacao aprovada com contêiner disponivel.';
}
