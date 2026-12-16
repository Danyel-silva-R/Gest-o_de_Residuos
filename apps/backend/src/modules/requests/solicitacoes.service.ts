import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ErroDeAplicacao, Erros } from '../../common/errors/erros';
import { PrismaService } from '../../common/prisma/prisma.service';
import { withTenant } from '../../database/tenant-context';
import type { DadosCriacao, DadosListagem } from './solicitacoes.dto';
import { gerarProtocolo } from './solicitacoes.rules';

/** Quem faz a requisicao: SEMPRE da sessao (`ctx`), nunca do corpo. */
export interface AutorDaSolicitacao {
  usuarioId: string;
  ip: string | null;
  userAgent?: string;
}

/** DTO de saida da solicitacao (JSON em camelCase, datas ISO 8601 em UTC). */
export interface SolicitacaoView {
  id: string;
  protocolo: string;
  organizationId: string;
  bairro: { id: string; nome: string };
  endereco: { logradouro: string; numero: string; complemento: string | null };
  descricao: string;
  situacao: string;
  dataRecebimento: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface HistoricoView {
  statusAnterior: string | null;
  statusNovo: string;
  comentario: string | null;
  dataRegistro: string;
}

export interface SolicitacaoDetalhe extends SolicitacaoView {
  historico: HistoricoView[];
}

export interface ListaDeSolicitacoes {
  items: SolicitacaoView[];
  meta: { page: number; pageSize: number; total: number };
}

/**
 * Resposta UNICA para organizacao que nao pode receber o pedido: inexistente,
 * inativa ou com bairro de outra organizacao. Sem distinguir os casos na
 * mensagem nem no codigo (D12): o corpo nao descobre o estado da organizacao
 * alem do que o cadastro publico ja mostra.
 */
const ORGANIZACAO_NAO_DISPONIVEL = 'Organizacao indisponivel para receber solicitacao.';

/**
 * Selecao explicita: a resposta nunca carrega `cidadaoId` (identificador de
 * outro usuario) nem dado pessoal — API_HTTP.md E6.
 */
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
 * Modulo `requests`: o cidadao cria e acompanha as PROPRIAS solicitacoes.
 *
 * Toda escrita de estado vai numa unica transacao `withTenant` (API_HTTP.md
 * E6): a solicitacao, o primeiro `historico_solicitacao` e a `auditoria` caem
 * juntos ou (erro/rollback) nenhum cai. O `tx` do callback e o unico cliente
 * permitido dentro dele — `this.prisma` fora do callback enxerga zero linhas
 * sob RLS e o defeito ficaria invisivel.
 */
@Injectable()
export class SolicitacoesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Cria a solicitacao ja `PENDENTE` (o status padrao do banco, declarado aqui
   * de proposito: nascimento com outro status seria regra de outro caso de uso).
   *
   * ─── Por que `criar` usa o tenant do CORPO e `listar` nao ──────────────────
   * Criar: o cidadao escolhe ONDE pedir. A organizacao do corpo e a intencao do
   * pedido, e ela so vira tenant depois de conferida no banco: EXISTE e esta
   * ATIVA, e o bairro e dela. Nao se exige historico do cidadao nessa
   * organizacao (D12) — o primeiro pedido numa prefeitura nova e legitimo, e
   * a linha criada passa a ser a prova para as leituras seguintes.
   * Ler: nao existe "onde" no pedido. A listagem e o detalhe so podem enxergar
   * o que o proprio cidadao pediu, entao o tenant vem de `tenantsDoCidadao`
   * (linhas de `solicitacao` do `cidadao_id` da sessao), nunca do cliente.
   *
   * ─── Enumeracao de organizacoes (aceita, de proposito) ─────────────────────
   * O 201/404 deste POST revela se uma organizacao existe e esta ativa. Isso e
   * aceito porque nao e segredo: o cadastro publico (`organizacao_publica_ativa`
   * na RLS) ja lista as organizacoes ATIVA a qualquer sessao, e o bairro
   * recusado tambem e enumeravel por desenho. O 404 e UNIFORME (organizacao
   * inexistente, inativa ou bairro de outra organizacao tem o mesmo codigo e a
   * mesma mensagem), para nao distinguir "existe mas inativa" de "nao existe";
   * e o teto de tentativas recusadas (`LimiteDeSolicitacoes`) impede que a
   * sonda vire varredura.
   */
  async criar(
    cidadaoId: string,
    dados: DadosCriacao,
    autor: Omit<AutorDaSolicitacao, 'usuarioId'>,
  ): Promise<SolicitacaoDetalhe> {
    const tenantId = dados.organizationId;
    return withTenant(
      this.prisma,
      { tenantId, userId: cidadaoId, scope: 'citizen' },
      async (tx) => {
        // A organizacao do corpo precisa EXISTIR e estar ATIVA. A leitura entra
        // no tenant do corpo: `organizacao_tenant` (id = app.current_tenant())
        // libera a linha exata, a ATIVA ou nao — a inativa e recusada aqui;
        // organizacao inexistente cai na mesma resposta (uniforme, D12).
        const organizacao = await tx.organizacao.findFirst({
          where: { id: tenantId, status: 'ATIVA' },
          select: { id: true },
        });
        if (!organizacao) {
          throw Erros.naoEncontrado(ORGANIZACAO_NAO_DISPONIVEL);
        }

        const bairro = await tx.bairro.findFirst({
          where: { id: dados.bairroId, tenantId },
          select: { id: true },
        });
        if (!bairro) {
          // Bairro inexistente ou de outra organizacao: o mesmo 404 uniforme.
          throw Erros.naoEncontrado(ORGANIZACAO_NAO_DISPONIVEL);
        }

        const endereco = await tx.enderecoAtendimento.create({
          data: {
            tenantId,
            bairroId: dados.bairroId,
            logradouro: dados.endereco.logradouro,
            numero: dados.endereco.numero,
            complemento: dados.endereco.complemento ?? null,
            referencia: dados.endereco.referencia ?? null,
          },
          select: { id: true },
        });

        // Protocolo: contador do processo por (tenant, competencia), semeado
        // pelo banco na PRIMEIRA emissao da competencia — sob o advisory lock
        // proprio e com o `app.tenant_id` desta transacao — e fail-closed se a
        // leitura da semente falhar. `solicitacoes.rules.ts` explica o desenho
        // e por que `app.gerar_protocolo` (MAX+1 da funcao do banco) nao serve.
        const protocolo = await gerarProtocolo(tx, tenantId, new Date());

        const criada = await tx.solicitacao.create({
          data: {
            tenantId,
            cidadaoId,
            bairroId: dados.bairroId,
            enderecoId: endereco.id,
            protocolo,
            descricao: dados.descricao,
            status: 'PENDENTE',
          },
          select: CAMPOS_DA_SOLICITACAO,
        });

        await tx.historicoSolicitacao.create({
          data: {
            tenantId,
            solicitacaoId: criada.id,
            statusAnterior: null,
            statusNovo: 'PENDENTE',
            autorId: cidadaoId,
            comentario: 'Solicitacao registrada pelo cidadao.',
          },
          select: { id: true },
        });

        await tx.auditoria.create({
          data: {
            tenantId,
            usuarioId: cidadaoId,
            acao: 'SOLICITACAO_CRIADA',
            entidade: 'solicitacao',
            entidadeId: criada.id,
            dados: { protocolo: criada.protocolo, bairroId: dados.bairroId },
            ip: autor.ip,
            userAgent: autor.userAgent,
          },
          select: { id: true },
        });

        return this.detalharTx(tx, criada);
      },
    );
  }

  /**
   * Lista SOMENTE as do proprio cidadao, num tenant resolvido no servidor.
   *
   * Causa raiz do D4 (medida): a policy de `solicitacao` exige
   * `tenant_id = app.current_tenant()`. Sem `app.tenant_id` na transacao,
   * `current_tenant()` e NULL e a tabela inteira fica invisivel — o `count`
   * devolve 0 sem erro, e "nao enxergo" fica indistinguivel de "nao tenho".
   * A linha sempre caiu no tenant certo (provado por consulta admin); o
   * defeito era o contexto de leitura nao chegar com tenant.
   *
   * O `tenantId` vem do vinculo ATIVO reconferido no banco pelo interceptor —
   * filtro, nunca autoridade: o `cidadaoId` e o da sessao e continua como
   * segunda camada em `listarTx`. `null` aqui e fail-closed: devolve vazio.
   */
  async listar(
    cidadaoId: string,
    tenantId: string | null,
    filtro: DadosListagem,
  ): Promise<ListaDeSolicitacoes> {
    if (!tenantId) {
      return { items: [], meta: { page: filtro.page, pageSize: filtro.pageSize, total: 0 } };
    }
    return withTenant(this.prisma, { tenantId, userId: cidadaoId, scope: 'citizen' }, (tx) =>
      this.listarTx(tx, cidadaoId, filtro),
    );
  }

  /**
   * Detalhe de uma solicitacao do proprio cidadao; qualquer outra (de outro
   * cidadao, de outra organizacao ou inexistente) responde 404 — o criterio de
   * aceite da etapa. Percorre os tenants conhecidos do cidadao (filtro, nunca
   * autoridade): a RLS so mostra a linha no tenant certo e o 404 vem do filtro
   * explicito por `cidadaoId`.
   */
  async detalhe(
    cidadaoId: string,
    tenantsAplicaveis: readonly (string | null)[],
    solicitacaoId: string,
  ): Promise<SolicitacaoDetalhe> {
    const tenants = [...new Set(tenantsAplicaveis.filter((id): id is string => !!id))];
    for (const tenantId of tenants) {
      const encontrada = await withTenant(
        this.prisma,
        { tenantId, userId: cidadaoId, scope: 'citizen' },
        (tx) => this.detalheTx(tx, cidadaoId, solicitacaoId),
      ).catch((erro: unknown) => {
        // 404 de um tenant e "nao tenho nada aqui": segue para o proximo.
        if (erro instanceof ErroDeAplicacao && erro.httpStatus === 404) {
          return null;
        }
        throw erro;
      });
      if (encontrada) {
        return encontrada;
      }
    }
    throw Erros.naoEncontrado('Solicitacao nao encontrada.');
  }

  private async listarTx(
    tx: Prisma.TransactionClient,
    cidadaoId: string,
    filtro: DadosListagem,
  ): Promise<ListaDeSolicitacoes> {
    const onde = {
      cidadaoId,
      // `organizationId` e FILTRO explicito de leitura (nunca autoridade); o
      // tenant aplicado na transacao vem de `req.ctx`, resolvido no servidor.
      ...(filtro.organizationId ? { tenantId: filtro.organizationId } : {}),
      ...(filtro.situacao ? { status: filtro.situacao } : {}),
    } satisfies Prisma.SolicitacaoWhereInput;
    const [total, linhas] = await Promise.all([
      tx.solicitacao.count({ where: onde }),
      tx.solicitacao.findMany({
        where: onde,
        orderBy: [{ dataRecebimento: 'desc' }, { id: 'desc' }],
        skip: (filtro.page - 1) * filtro.pageSize,
        take: filtro.pageSize,
        select: CAMPOS_DA_SOLICITACAO,
      }),
    ]);
    return {
      items: linhas.map((linha) => this.paraView(linha)),
      meta: { page: filtro.page, pageSize: filtro.pageSize, total },
    };
  }

  private async detalheTx(
    tx: Prisma.TransactionClient,
    cidadaoId: string,
    solicitacaoId: string,
  ): Promise<SolicitacaoDetalhe> {
    const linha = await tx.solicitacao.findFirst({
      // RLS ja limita ao cidadao; o filtro explicito e a segunda camada.
      where: { id: solicitacaoId, cidadaoId },
      select: CAMPOS_DA_SOLICITACAO,
    });
    if (!linha) {
      throw Erros.naoEncontrado('Solicitacao nao encontrada.');
    }
    return this.detalharTx(tx, linha);
  }

  private async detalharTx(
    tx: Prisma.TransactionClient,
    linha: SolicitacaoSelecionada,
  ): Promise<SolicitacaoDetalhe> {
    const historico = await tx.historicoSolicitacao.findMany({
      where: { solicitacaoId: linha.id },
      orderBy: [{ dataRegistro: 'asc' }, { id: 'asc' }],
      select: { statusAnterior: true, statusNovo: true, comentario: true, dataRegistro: true },
    });
    return {
      ...this.paraView(linha),
      historico: historico.map((item) => ({
        statusAnterior: item.statusAnterior,
        statusNovo: item.statusNovo,
        comentario: item.comentario,
        dataRegistro: item.dataRegistro.toISOString(),
      })),
    };
  }

  private paraView(linha: SolicitacaoSelecionada): SolicitacaoView {
    return {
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
  }
}
