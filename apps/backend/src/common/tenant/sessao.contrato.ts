/** Contrato que o `TenantInterceptor` (modulo comum) usa para ler a sessao. */
export interface LeitorDeSessao {
  ler(token: string): Promise<{ id: string; usuarioId: string } | null>;
}
