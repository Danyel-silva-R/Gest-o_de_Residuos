/**
 * Regras puras do modulo users (perfil do proprio titular).
 * Nenhuma delas aceita campo que altere papel, organizacao ou situacao.
 */

import type { PapelMembro } from '../../db/entidades/membro-organizacao.entidade';
import { permissoesEfetivas } from '../organizacoes/organizacoes.regras';

export interface VinculoResumo {
  organizacaoId: string;
  organizacaoNome: string | null;
  papel: PapelMembro | string;
  ativo: boolean;
}

/** GET /me: so vinculos ativos viram permissao efetiva. */
export function resumoVinculos(vinculos: VinculoResumo[]): VinculoResumo[] {
  return vinculos.map((v) => ({
    organizacaoId: v.organizacaoId,
    organizacaoNome: v.organizacaoNome,
    papel: v.papel,
    ativo: v.ativo,
  }));
}

export function permissoesDoUsuario(vinculos: VinculoResumo[]): string[] {
  const saida = new Set<string>();
  for (const vinculo of vinculos) {
    if (!vinculo.ativo) {
      continue;
    }
    for (const permissao of permissoesEfetivas(vinculo.papel as PapelMembro)) {
      saida.add(permissao);
    }
  }
  return [...saida].sort();
}

export function telefoneValido(telefone: string): boolean {
  return /^\d{10,11}$/.test(telefone);
}

/** Nome como o usuario digitou, sem espaços duplos. */
export function normalizarNome(nome: string): string {
  return nome.trim().replace(/\s+/g, ' ');
}
