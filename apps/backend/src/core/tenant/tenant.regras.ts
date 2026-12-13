/**
 * Regras puras de isolamento por organizacao (tenant).
 * Isolamento nao depende do front nem do banco: depende destas funcoes.
 */

export interface VinculoDoUsuario {
  id: string;
  organizacaoId: string;
  papel: string;
  ativo: boolean;
  versaoVinculo: number;
  organizacao: { ativa: boolean } | null;
}

export interface OrganizacaoPublica {
  ativa: boolean;
}

/**
 * URL com `organizacaoId` de outra organizacao responde 404, nunca 403:
 * 403 revelaria que o recurso existe (guia, secao 7).
 */
export function organizacaoDaUrlConfere(
  organizacaoDaUrl: string | null | undefined,
  organizacaoDoVinculo: string | null | undefined,
): boolean {
  if (!organizacaoDaUrl) {
    return true;
  }
  return !!organizacaoDoVinculo && organizacaoDaUrl === organizacaoDoVinculo;
}

/** Leitura publica de bairros so para organizacao ativa. */
export function organizacaoPodeSerConsultadaPublicamente(
  organizacao: OrganizacaoPublica | null,
): boolean {
  return !!organizacao && organizacao.ativa;
}

export function inventarioDeBairros(
  bairros: { id: string; nome: string; slug: string }[],
): { id: string; nome: string; slug: string }[] {
  return bairros.map((b) => ({ id: b.id, nome: b.nome, slug: b.slug }));
}
