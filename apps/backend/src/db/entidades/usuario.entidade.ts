import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export type SituacaoUsuario = 'ativo' | 'pendente' | 'bloqueado';

/**
 * Conta da plataforma (cidadao ou interno). O papel (administrador/operador)
 * vive no vinculo MembroOrganizacao; aqui so existe para o superadministrador
 * global, que e decisao pendente (ETAPAS 01/02) e por isso nunca e atribuido.
 * `senhaHash` nunca sai em resposta nem em log.
 */
@Entity({ name: 'usuario' })
export class Usuario {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  @Column({ type: 'varchar', name: 'nome', length: 160 })
  nome!: string;

  /** Guardado em minusculas pela aplicacao. */
  @Index('usuario_email_idx', { unique: true })
  @Column({ type: 'varchar', name: 'email', length: 160 })
  email!: string;

  @Column({ type: 'varchar', name: 'senha_hash', length: 255 })
  senhaHash!: string;

  @Column({ type: 'varchar', name: 'telefone', length: 20, nullable: true })
  telefone!: string | null;

  @Column({ type: 'varchar', name: 'cpf', length: 11, nullable: true })
  cpf!: string | null;

  @Column({ type: 'varchar', name: 'situacao', length: 20, default: 'ativo' })
  situacao!: SituacaoUsuario;

  /** Trocar a senha incrementa, invalidando qualquer sessao anterior. */
  @Column({ type: 'integer', name: 'versao_sessao', default: 0 })
  versaoSessao!: number;

  @Column({ type: 'timestamptz', name: 'ultimo_acesso_em', nullable: true })
  ultimoAcessoEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'atualizada_em' })
  atualizadaEm!: Date;
}
