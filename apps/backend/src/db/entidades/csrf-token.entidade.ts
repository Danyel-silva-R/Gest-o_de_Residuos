import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

/**
 * Token CSRF de uso unico. O cookie `csrf` guarda o token; o banco guarda o hash.
 * Requisicao que muda dados sem `X-CSRF-Token` valido recebe 403 sem gravar nada.
 */
@Entity({ name: 'csrf_token' })
export class CsrfToken {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Index('csrf_token_hash_idx', { unique: true })
  @Column({ type: 'varchar', name: 'token_hash', length: 64 })
  tokenHash!: string;

  /** Sessao a que o token pertence (nulo antes do login). */
  @Column({ type: 'uuid', name: 'sessao_id', nullable: true })
  sessaoId!: string | null;

  @Column({ type: 'timestamptz', name: 'expira_em' })
  expiraEm!: Date;

  @Column({ type: 'timestamptz', name: 'usada_em', nullable: true })
  usadaEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;
}
