/**
 * Regra de bloqueio de login (RF02 / C7 das convenções).
 *
 * Funções puras: recebem a lista de instantes de falha já como número de
 * milissegundos e o relógio atual. Nenhum I/O, nenhum `Date.now()` escondido.
 *
 * Contrato: contam as `limite` primeiras falhas recentes. Quando a próxima
 * tentativa seria a de número `limite + 1`, ela é barrada: a 6ª com limite 5.
 */

export interface BloqueioLogin {
  /** `true` quando a requisição atual deve ser barrada com 429. */
  bloqueado: boolean;
  /** Segundos até a tentativa mais antiga da janela sair dela (para o Retry-After). */
  retryAfterSegundos: number;
}

/** Falhas consideradas: as que caíram dentro da janela `[agora - janela, agora]`. */
export function falhasNaJanela(
  falhasEm: readonly number[],
  agora: number,
  janelaMs: number,
): number[] {
  const inicio = agora - janelaMs;
  return falhasEm
    .filter((instante) => instante >= inicio && instante <= agora)
    .sort((a, b) => a - b);
}

/** Decide se a tentativa atual está bloqueada e por quanto tempo. */
export function avaliarBloqueioLogin(
  falhasEm: readonly number[],
  agora: number,
  limite: number,
  janelaMs: number,
): BloqueioLogin {
  const recentes = falhasNaJanela(falhasEm, agora, janelaMs);
  const primeiraDaJanela = recentes[0];

  if (limite <= 0 || recentes.length < limite || primeiraDaJanela === undefined) {
    return { bloqueado: false, retryAfterSegundos: 0 };
  }

  // A falha mais antiga continua contando até `instante + janela`; daí em diante a
  // janela desliza e o número de falhas cai para `limite - 1`.
  const liberaEm = primeiraDaJanela + janelaMs;
  const retryAfterSegundos = Math.max(1, Math.ceil((liberaEm - agora) / 1000));
  return { bloqueado: true, retryAfterSegundos };
}

/** Remove as falhas que já saíram da janela (manutenção do armazenamento). */
export function falhasAindaRelevantes(
  falhasEm: readonly number[],
  agora: number,
  janelaMs: number,
): number[] {
  return falhasNaJanela(falhasEm, agora, janelaMs);
}
