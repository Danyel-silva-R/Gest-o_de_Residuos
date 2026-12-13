import { createHmac, randomBytes } from 'node:crypto';

/**
 * UUID v7: prefixo pelo tempo (ordem de insercao) + aleatorio.
 * Identificadores publicos sao UUID v7; nenhuma PK numerica.
 */
export function gerarId(): string {
  const bytes = randomBytes(16);
  const ms = BigInt(Date.now());
  bytes[0] = Number((ms >> 40n) & 0xffn);
  bytes[1] = Number((ms >> 32n) & 0xffn);
  bytes[2] = Number((ms >> 24n) & 0xffn);
  bytes[3] = Number((ms >> 16n) & 0xffn);
  bytes[4] = Number((ms >> 8n) & 0xffn);
  bytes[5] = Number(ms & 0xffn);
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Token opaco para cookie (32 bytes em base64url). */
export function gerarToken(): string {
  return randomBytes(32).toString('base64url');
}

/** O banco guarda so o hash (HMAC com o segredo da aplicacao). */
export function hashToken(segredo: string, token: string): string {
  return createHmac('sha256', segredo).update(token).digest('hex');
}

/** Slug de nome/URL: minusculas, sem acento, hifen entre palavras. */
export function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
