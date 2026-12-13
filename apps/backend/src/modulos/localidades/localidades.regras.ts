/**
 * Regras puras de localidade: nome de bairro e valido, slug estavel.
 * O slug e o que o filtro publico usa; trocar o nome muda o slug.
 */

import { slugificar } from '../../core/sessao/aleatorio';

export function nomeDeBairroValido(nome: string): boolean {
  return slugificar(nome).length >= 2;
}

export function slugDaLocalidade(nome: string): string {
  return slugificar(nome);
}

/** Mesma lista de nomes sem repeticao e sem espaco nas pontas. */
export function normalizarMunicipios(nomes: string[]): string[] {
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const bruto of nomes) {
    const nome = bruto.trim().replace(/\s+/g, ' ');
    const chave = nome.toLowerCase();
    if (nome.length > 0 && !vistos.has(chave)) {
      vistos.add(chave);
      saida.push(nome);
    }
  }
  return saida;
}
