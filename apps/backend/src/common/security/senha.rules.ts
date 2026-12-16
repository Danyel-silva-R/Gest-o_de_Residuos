/** Senhas e tokens: Argon2id (formato `$argon2id$v=19$...`). */

/** Senha em claro nunca sai do banco: o hash Argon2id e a unica forma aceita. */
export function ehHashArgon2id(valor: string | null | undefined): boolean {
  return typeof valor === 'string' && valor.startsWith('$argon2id$v=19$');
}

/** Detecta hash Argon2 com `memoryCost` abaixo do minimo (rehash no login). */
export function precisaRehash(hash: string, memoriaKibMinima: number): boolean {
  const memoria = /\$m=(\d+),t=\d+,p=\d+\$/.exec(hash);
  if (!memoria || memoria[1] === undefined) {
    return true;
  }
  return Number(memoria[1]) < memoriaKibMinima;
}

/** Senha forte minima do cadastro: 8+, letra e numero (o resto e opcional). */
export function senhaValida(senha: string): boolean {
  return senha.length >= 8 && senha.length <= 128 && /[A-Za-z]/.test(senha) && /\d/.test(senha);
}
