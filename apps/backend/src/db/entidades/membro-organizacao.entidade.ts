import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Organizacao } from './organizacao.entidade';
import { Usuario } from './usuario.entidade';

export type PapelMembro = 'administrador' | 'operador';

/**
 * Vinculo de um usuario com uma organizacao (tenant). O papel conferido em toda
 * rota administrativa sai daqui. Chave composta (organizacao_id, id).
 */
@Entity({ name: 'membro_organizacao' })
export class MembroOrganizacao {
  @PrimaryColumn({ type: 'uuid', name: 'organizacao_id' })
  organizacaoId!: string;

  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'uuid', name: 'usuario_id' })
  usuarioId!: string;

  @Column({ type: 'varchar', name: 'papel', length: 20 })
  papel!: PapelMembro;

  @Column({ type: 'boolean', name: 'ativo', default: true })
  ativo!: boolean;

  /** Sessao criada antes de desativar o vinculo deixa de valer. */
  @Column({ type: 'integer', name: 'versao_vinculo', default: 1 })
  versaoVinculo!: number;

  @Column({ type: 'timestamptz', name: 'desativado_em', nullable: true })
  desativadoEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @ManyToOne(() => Organizacao, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizacao_id' })
  organizacao!: Organizacao;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario!: Usuario;
}
