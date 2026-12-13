/**
 * Mascara dados pessoais antes de qualquer log.
 * Regra do projeto: CPF, e-mail e telefone nunca aparecem inteiros em log.
 */

export function mascararCpf(valor: string): string {
  return valor.replace(/(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g, '***.***.***-**');
}

export function mascararEmail(valor: string): string {
  return valor.replace(
    /\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    '$1***@$2',
  );
}

export function mascararTelefone(valor: string): string {
  // Com DDD e sem: (94) 99123-4567, 94 99123-4567, 94991234567, +55 94 99123-4567
  return valor.replace(/(\+?55[\s-]?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}\b/g, '(**)*****-****');
}

export function mascararTexto(texto: string): string {
  return mascararTelefone(mascararEmail(mascararCpf(texto)));
}

/** Chaves cujo valor inteiro e omitido (nunca aparece, nem mascarado). */
const CHAVES_OMITIDAS = new Set([
  'senha',
  'senhaHash',
  'senhahash',
  'password',
  'token',
  'cookie',
  'authorization',
]);

/** Chaves mascaradas de forma especifica, mantendo o formato util (dominio, DDD). */
const CHAVES_MASCARADAS = new Set(['cpf', 'email', 'telefone']);

export function mascararPorChave(chave: string, valor: string): string {
  if (chave === 'cpf') {
    return mascararCpf(valor);
  }
  if (chave === 'email') {
    return mascararEmail(valor);
  }
  return mascararTelefone(valor);
}

/** Aprofunda em objetos e arrays mascarando strings e chaves sensiveis. */
export function mascararObjeto<T>(valor: T, chavePai?: string): T {
  if (typeof valor === 'string') {
    if (chavePai && CHAVES_OMITIDAS.has(chavePai)) {
      return '[omitido]' as T;
    }
    if (chavePai && CHAVES_MASCARADAS.has(chavePai)) {
      return mascararPorChave(chavePai, valor) as T;
    }
    return mascararTexto(valor) as T;
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => mascararObjeto(item, chavePai)) as T;
  }
  if (valor && typeof valor === 'object') {
    const saida: Record<string, unknown> = {};
    for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
      saida[chave] = mascararObjeto(item, chave);
    }
    return saida as T;
  }
  return valor;
}
