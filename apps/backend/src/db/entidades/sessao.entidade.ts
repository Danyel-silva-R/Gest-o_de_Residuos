import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Usuario } from './usuario.entidade';

/**
 * Sessao autenticada. O cookie guarda o token; o banco guarda so o hash
 * (sha256 com SESSAO_SEGREDO). Revogar = preencher `revogada_em`.
 */
@Entity({ name: 'sessao' })
@Index('sessao_usuario_idx', ['usuarioId'])
export class Sessao {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'uuid', name: 'usuario_id' })
  usuarioId!: string;

  @Index('sessao_hash_idx', { unique: true })
  @Column({ type: 'varchar', name: 'token_hash', length: 64 })
  tokenHash!: string;

  /** Vinculo usado na sessao (nulo para sessao de cidadao sem organizacao). */
  @Column({ type: 'uuid', name: 'organizacao_id', nullable: true })
  organizacaoId!: string | null;

  @Column({ type: 'uuid', name: 'membro_id', nullable: true })
  membroId!: string | null;

  @Column({ type: 'integer', name: 'versao_usuario' })
  versaoUsuario!: number;

  @Column({ type: 'integer', name: 'versao_vinculo', nullable: true })
  versaoVinculo!: number | null;

  @Column({ type: 'varchar', name: 'ip_hash', length: 64, nullable: true })
  ipHash!: string | null;

  /** Hash do User-Agent: permite listar sessoes sem guardar dado pessoal. */
  @Column({ type: 'varchar', name: 'dispositivo_hash', length: 64, nullable: true })
  dispositivoHash!: string | null;

  @Column({ type: 'timestamptz', name: 'expira_em' })
  expiraEm!: Date;

  @Column({ type: 'timestamptz', name: 'revogada_em', nullable: true })
  revogadaEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario!: Usuario;
}
