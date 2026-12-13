import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { Organizacao } from './organizacao.entidade';

/**
 * Bairro de uma organizacao (tenant). A chave e composta (organizacao_id, id)
 * para que nenhuma referencia atravesse organizacoes.
 */
@Entity({ name: 'bairro' })
@Unique('bairro_organizacao_slug_uq', ['organizacaoId', 'slug'])
export class Bairro {
  @PrimaryColumn({ type: 'uuid', name: 'organizacao_id' })
  organizacaoId!: string;

  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'varchar', name: 'nome', length: 120 })
  nome!: string;

  @Column({ type: 'varchar', name: 'slug', length: 120 })
  slug!: string;

  @Column({ type: 'boolean', name: 'ativo', default: true })
  ativo!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @ManyToOne(() => Organizacao, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizacao_id' })
  organizacao!: Organizacao;
}
