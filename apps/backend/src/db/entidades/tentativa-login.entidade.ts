import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

/**
 * Falha de login por par (identificador, IP) numa janela de 5 minutos.
 * A contagem e a decisao de 429 sao regras puras (auth.regras.ts); esta tabela
 * so guarda o fato e sobrevive a reinicio do processo.
 */
@Entity({ name: 'tentativa_login' })
@Index('tentativa_login_par_idx', ['identificador', 'ipHash', 'criadaEm'])
export class TentativaLogin {
  @PrimaryColumn({ type: 'uuid', name: 'id' })
  id!: string;

  /** E-mail em minusculas ou CPF: nunca sai em resposta nem em log. */
  @Column({ type: 'varchar', name: 'identificador', length: 160 })
  identificador!: string;

  @Column({ type: 'varchar', name: 'ip_hash', length: 64 })
  ipHash!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'criada_em' })
  criadaEm!: Date;
}
