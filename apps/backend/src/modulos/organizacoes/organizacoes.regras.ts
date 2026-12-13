import {
  organizacaoDaUrlConfere,
  organizacaoPodeSerConsultadaPublicamente,
} from '../../core/tenant/tenant.regras';
import type { PapelMembro } from '../../db/entidades/membro-organizacao.entidade';

/**
 * Regras puras do modulo organizacoes: quem ve o que, sem I/O.
 * Bairros: leitura publica so para organizacao ativa (H7.1); escrita so por
 * administrador do proprio vinculo (a etapa 02 amplia membros e convites).
 */

export const PERMISSOES_POR_PAPEL: Record<PapelMembro, string[]> = {
  administrador: ['organizacao:ler', 'organizacao:administrar', 'bairros:gerenciar'],
  operador: ['organizacao:ler'],
};

export function permissoesEfetivas(papel: PapelMembro | null | undefined): string[] {
  if (!papel) {
    return [];
  }
  return PERMISSOES_POR_PAPEL[papel] ?? [];
}

export function podeAdministrar(papel: PapelMembro | null | undefined): boolean {
  return papel === 'administrador';
}

/** Escrita de bairros: administrador + vinculo ativo + organizacao ativa + URL. */
export function podeGerenciarBairros(
  vinculo: {
    organizacaoId: string;
    papel: PapelMembro;
    ativo: boolean;
    organizacao: { ativa: boolean } | null;
  } | null,
  organizacaoDaUrl: string | null,
): boolean {
  if (!vinculo || !vinculo.ativo || !vinculo.organizacao?.ativa) {
    return false;
  }
  if (!podeAdministrar(vinculo.papel)) {
    return false;
  }
  return organizacaoDaUrlConfere(organizacaoDaUrl, vinculo.organizacaoId);
}

/** Organizacao ativa + servico publico aparece em /organizacoes/publicas. */
export function organizacaoPublicaVisivel(organizacao: {
  ativa: boolean;
  servicoPublico: boolean;
}): boolean {
  return organizacaoPodeSerConsultadaPublicamente(organizacao) && organizacao.servicoPublico;
}
