import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * Organizacao = tenant. `ativa = false` corta login e rotas administrativas.
 * Cidades atendidas ficam em `municipios` (lista de nomes), porque o vinculo
 * com a tabela `municipio` depende do DER do dono do banco (decisao pendente).
 * Bairros, membros e configuracao referenciam esta tabela por FK composta.
 */
@Entity({ name: 'organizacao' })
export class Organizacao {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'varchar', name: 'nome', length: 160 })
  nome!: string;

  @Index('organizacao_slug_idx', { unique: true })
  @Column({ type: 'varchar', name: 'slug', length: 80 })
  slug!: string;

  @Column({ type: 'text', name: 'descricao', nullable: true })
  descricao!: string | null;

  @Column({ type: 'jsonb', name: 'municipios', default: () => "'[]'" })
  municipios!: string[];

  @Column({ type: 'varchar', name: 'fuso_horario', length: 60, default: 'America/Sao_Paulo' })
  fusoHorario!: string;

  @Index('organizacao_ativa_idx')
  @Column({ type: 'boolean', name: 'ativa', default: true })
  ativa!: boolean;

  @Column({ type: 'boolean', name: 'servico_publico', default: true })
  servicoPublico!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'atualizada_em' })
  atualizadaEm!: Date;
}
