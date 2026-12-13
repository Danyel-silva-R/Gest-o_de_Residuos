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
 * Token de recuperacao de senha (uso unico, 30 min). Guarda so o hash do token.
 * O token em claro nunca e logado nem devolvido por rota HTTP.
 */
@Entity({ name: 'recuperacao_senha' })
export class RecuperacaoSenha {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'uuid', name: 'usuario_id' })
  usuarioId!: string;

  @Index('recuperacao_senha_hash_idx', { unique: true })
  @Column({ type: 'varchar', name: 'token_hash', length: 64 })
  tokenHash!: string;

  @Column({ type: 'timestamptz', name: 'expira_em' })
  expiraEm!: Date;

  @Column({ type: 'timestamptz', name: 'usada_em', nullable: true })
  usadaEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario!: Usuario;
}
