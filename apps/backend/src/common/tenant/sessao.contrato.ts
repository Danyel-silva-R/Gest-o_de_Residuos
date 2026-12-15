/** Contrato que o `TenantInterceptor` (modulo comum) usa para ler a sessao. */
export interface LeitorDeSessao {
  /** `tenantId` e apenas o ULTIMO vinculo ativo (candidato); a autorizacao e sempre reconferida no banco. */
  ler(token: string): Promise<{ id: string; usuarioId: string; tenantId?: string | null } | null>;
}
