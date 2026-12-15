/**
 * Mascaramento de dados pessoais em log (C7 das convenções / LGPD).
 *
 * Regras:
 *  - E-mail: primeira letra + `***` + `@` + dominio -> `m***@exemplo.com`.
 *  - CPF: mantem os dois ultimos digitos -> `***.***.***-12`.
 *  - Telefone: mantem DDD e os quatro ultimos digitos -> `(94)*****-1234`.
 *  - Token/segredo: nunca aparece; so um prefixo minusculo para correlacao.
 *  - `mascaraObjeto` desce em objetos, arrays e Map/Set sem estourar em ciclos.
 */

const EMAIL = /([^\s@]+)@([^\s@]+\.[^\s@]+)/g;
const CPF = /(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/g;
const TELEFONE = /(?:(?:\+|00)55[\s-]?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}\b/g;

const MASCARA = '***';

export function mascararEmail(email: string): string {
  const valor = email.trim();
  const arroba = valor.lastIndexOf('@');
  if (arroba <= 0) {
    return MASCARA;
  }
  const local = valor.slice(0, arroba);
  const dominio = valor.slice(arroba + 1);
  if (dominio.length === 0) {
    return MASCARA;
  }
  return `${local.slice(0, 1)}${MASCARA}@${dominio}`;
}

export function mascararCPF(cpf: string): string {
  const digitos = cpf.replace(/\D/g, '');
  if (digitos.length !== 11) {
    return MASCARA;
  }
  return `***.***.***-${digitos.slice(-2)}`;
}

export function mascararTelefone(telefone: string): string {
  const digitos = telefone.replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 13) {
    return MASCARA;
  }
  const local = digitos.length > 11 ? digitos.slice(-11) : digitos;
  const ddd = local.slice(0, 2);
  const final = local.slice(-4);
  return `(${ddd})*****-${final}`;
}

/** Token, cookie ou segredo: mostra no maximo 4 caracteres do prefixo. */
export function mascararToken(token: string): string {
  const valor = token.trim();
  if (valor.length <= 4) {
    return MASCARA;
  }
  return `${valor.slice(0, 4)}${MASCARA}`;
}

const CHAVES_SENSIVEIS = [
  'senha',
  'password',
  'senhahash',
  'passwordhash',
  'token',
  'cookie',
  'authorization',
  'secret',
  'segredo',
  'cpf',
  'email',
  'telefone',
  'phone',
];

function chaveSensivel(chave: string): boolean {
  const normalizada = chave.toLowerCase().replace(/[_-]/g, '');
  return CHAVES_SENSIVEIS.some((sensivel) => normalizada.includes(sensivel));
}

/** Mascara os dados pessoais que aparecem no meio de um texto livre. */
export function mascararTexto(texto: string): string {
  return texto
    .replace(EMAIL, (ocorrencia) => mascararEmail(ocorrencia))
    .replace(CPF, (ocorrencia) => mascararCPF(ocorrencia))
    .replace(TELEFONE, (ocorrencia) => mascararTelefone(ocorrencia));
}

function mascararValorSensivel(chave: string, valor: unknown): unknown {
  if (typeof valor !== 'string') {
    return valor === null || valor === undefined ? valor : MASCARA;
  }
  const normalizada = chave.toLowerCase().replace(/[_-]/g, '');
  if (normalizada.includes('email')) {
    return mascararEmail(valor);
  }
  if (normalizada.includes('cpf')) {
    return mascararCPF(valor);
  }
  if (normalizada.includes('telefone') || normalizada.includes('phone')) {
    return mascararTelefone(valor);
  }
  return mascararToken(valor);
}

/**
 * Aprofunda em objetos e arrays mascarando valores sensiveis e os dados
 * pessoais que aparecem em strings. Seguro contra referencias circulares.
 */
export function mascaraObjeto(valor: unknown, visitados: WeakSet<object> = new WeakSet()): unknown {
  if (valor === null || valor === undefined) {
    return valor;
  }
  if (typeof valor === 'string') {
    return mascararTexto(valor);
  }
  if (typeof valor !== 'object') {
    return valor;
  }
  if (visitados.has(valor)) {
    return '[ciclo]';
  }
  visitados.add(valor);

  if (Array.isArray(valor)) {
    return valor.map((item) => mascaraObjeto(item, visitados));
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (valor instanceof Error) {
    return mascaraObjeto({ nome: valor.name, mensagem: valor.message }, visitados);
  }
  if (valor instanceof Map) {
    const saida: Record<string, unknown> = {};
    for (const [chave, item] of valor.entries()) {
      saida[String(chave)] = chaveSensivel(String(chave))
        ? mascararValorSensivel(String(chave), item)
        : mascaraObjeto(item, visitados);
    }
    return saida;
  }

  const saida: Record<string, unknown> = {};
  for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
    saida[chave] = chaveSensivel(chave)
      ? mascararValorSensivel(chave, item)
      : mascaraObjeto(item, visitados);
  }
  return saida;
}
