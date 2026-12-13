import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * Municipio atendido pela plataforma (Breu Branco e Tucurui, PA).
 * Referencia global: nao e entidade operacional, portanto nao tem tenant.
 * A ingestao de municipios ja cadastrados e decisao pendente (ETAPAS 01).
 */
@Entity({ name: 'municipio' })
export class Municipio {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Index('municipio_codigo_ibge_idx', { unique: true, where: '"codigo_ibge" IS NOT NULL' })
  @Column({ type: 'varchar', name: 'codigo_ibge', length: 7, nullable: true })
  codigoIbge!: string | null;

  @Column({ type: 'varchar', name: 'nome', length: 120 })
  nome!: string;

  @Column({ type: 'varchar', name: 'uf', length: 2, default: 'PA' })
  uf!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'atualizada_em' })
  atualizadaEm!: Date;
}
