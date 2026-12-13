import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organizacao } from './organizacao.entidade';

/** Uma linha por organizacao. Dados de contato sao dado pessoal: mascarar no log. */
@Entity({ name: 'configuracao_organizacao' })
export class ConfiguracaoOrganizacao {
  @PrimaryColumn({ type: 'uuid', name: 'organizacao_id' })
  organizacaoId!: string;

  @Column({ type: 'varchar', name: 'telefone', length: 20, nullable: true })
  telefone!: string | null;

  @Column({ type: 'varchar', name: 'email', length: 160, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', name: 'horario_atendimento', length: 160, nullable: true })
  horarioAtendimento!: string | null;

  @Column({ type: 'varchar', name: 'prazo_dias', length: 4, default: '2' })
  prazoDias!: string;

  @Column({ type: 'varchar', name: 'prorrogacao_dias', length: 4, default: '1' })
  prorrogacaoDias!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'atualizada_em' })
  atualizadaEm!: Date;

  @ManyToOne(() => Organizacao, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizacao_id' })
  organizacao!: Organizacao;
}
