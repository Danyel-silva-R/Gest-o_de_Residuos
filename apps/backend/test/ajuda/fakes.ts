import type { DataSource, ObjectLiteral, Repository } from 'typeorm';
import type { Origem } from '../../src/db/data-source';

/**
 * Banco falso para teste unitario: implementa o subconjunto que os services
 * chamam (getRepository(...).insert/findOne/update e createQueryBuilder com
 * select/where/andWhere/orderBy/update/delete). Nao e PostgreSQL: o teste de
 * integracao usa o banco de verdade.
 */

type Linha = Record<string, unknown>;

export class TabelaFalsa {
  constructor(readonly banco: BancoFalso) {}
  linhas: Linha[] = [];
  /**
   * Nome da entidade no createQueryBuilder. O TypeORM real exige alvo em
   * update()/delete(); por isso o padrao aqui e recusar, como o banco de verdade.
   */
  entidade = '';
  /** Entidade do update()/delete(): o banco real exige o alvo (e nao o aceita vazio). */
  alvo = '';
  /** Consultas feitas pelo service: cobrem getMany/getRawMany no banco falso. */
  readonly consultas: string[] = [];

  async insert(dados: Linha | Linha[]): Promise<void> {
    for (const linha of Array.isArray(dados) ? dados : [dados]) {
      this.linhas.push({ ...linha });
    }
  }

  async findOne(opcoes: {
    where?: Linha;
    order?: Record<string, 'ASC' | 'DESC'>;
  }): Promise<Linha | null> {
    const filtro = opcoes.where ?? {};
    const achadas = this.linhas.filter((l) => Object.entries(filtro).every(([k, v]) => l[k] === v));
    const ordenacao = opcoes.order ? Object.entries(opcoes.order)[0] : undefined;
    if (ordenacao) {
      const [campo, direcao] = ordenacao;
      achadas.sort((a, b) => {
        const x = String(a[campo]);
        const y = String(b[campo]);
        return direcao === 'ASC' ? x.localeCompare(y) : y.localeCompare(x);
      });
    }
    const primeira = achadas[0];
    return primeira ? { ...primeira } : null;
  }
}

/** Converte "t.criada_em" / "coluna" no nome da propriedade da linha fake. */
function campo(nome: string): string {
  return nome.split('.')[1] ?? nome;
}

const emTempo = (v: unknown): number =>
  v instanceof Date ? v.getTime() : typeof v === 'string' ? new Date(v).getTime() : Number(v);

/**
 * Interpreta uma condicao SQL simples (`coluna = :param`, `coluna <= :param`,
 * `coluna <> :param`, `coluna IS NULL`, `coluna IS NOT NULL`, `alias.coluna`
 * e variaveis `"alias.coluna"` do TypeORM), inclusive com OR entre colunas.
 */
function condicaoSql(sql: string, params: Linha): (linha: Linha) => boolean {
  const opcoes: ((l: Linha) => boolean)[] = [];
  const igualdades = [
    ...sql.matchAll(/(?<![<>!])=?\s*([\w.]+)\s*(=|<>)\s*:(\w+)/g),
    ...sql.matchAll(/(?<![<>!])=?\s*([\w.]+)\s*(=|<>)\s*"[\w.]+"/g),
  ];
  for (const t of igualdades) {
    const coluna = campo(t[1] as string);
    const op = t[2];
    // Nas variaveis "entidade.coluna" o valor comparado vem de :entidade_coluna.
    const valor = t[3] ? params[t[3]] : params[`b_${coluna}_valor`];
    opcoes.push((l) => (op === '=' ? l[coluna] === valor : l[coluna] !== valor));
  }
  for (const t of sql.matchAll(/([\w.]+)\s*(<=|>=|<|>)\s*:(\w+)/g)) {
    const coluna = campo(t[1] as string);
    const op = t[2];
    const alvo = params[t[3] as string];
    opcoes.push((l) => {
      const a = emTempo(l[coluna]);
      const b = emTempo(alvo);
      if (op === '<=') return a <= b;
      if (op === '>=') return a >= b;
      return op === '<' ? a < b : a > b;
    });
  }
  for (const t of sql.matchAll(/([\w.]+)\s+IS\s+(NOT\s+)?NULL/gi)) {
    const coluna = campo(t[1] as string);
    const negado = Boolean(t[2]);
    opcoes.push((l) => (l[coluna] === null || l[coluna] === undefined) !== negado);
  }
  if (!opcoes.length) {
    return () => true;
  }
  // Sem OR, as condicoes se somam; com OR, basta uma (uso mais simples nos services).
  const algum = /\bOR\b/i.test(sql);
  return (l) => (algum ? opcoes.some((c) => c(l)) : opcoes.every((c) => c(l)));
}

class ConsultaFalsa {
  private filtros: ((linha: Linha) => boolean)[] = [];
  private valores: Linha = {};
  private selecao: string[] = [];
  private ordenacao: { campo: string; direcao: 'ASC' | 'DESC' } | null = null;
  private tipo: 'select' | 'update' | 'delete' = 'select';

  constructor(
    private readonly tabela: TabelaFalsa,
    private readonly entidade: string,
  ) {}

  select(selecao?: string[]): this {
    this.selecao = (selecao ?? []).map(campo);
    return this;
  }

  /**
   * Cada where/andWhere e um AND com a sua propria condicao. A chave do
   * parametro nao serve como nome de coluna: "revogada_em IS NULL" e
   * "expira_em > :desde" filtram colunas diferentes.
   */
  where(sql: string, params: Linha = {}): this {
    this.filtros.push(condicaoSql(sql, params));
    return this;
  }

  andWhere(sql: string, params: Linha = {}): this {
    return this.where(sql, params);
  }

  orderBy(nome: string, direcao: 'ASC' | 'DESC' = 'ASC'): this {
    this.ordenacao = { campo: campo(nome), direcao };
    return this;
  }

  update(entidade?: string): this {
    this.tabela.alvo = (entidade ?? '').toLowerCase();
    this.tipo = 'update';
    return this;
  }

  delete(entidade?: string): this {
    this.tabela.alvo = (entidade ?? '').toLowerCase();
    this.tipo = 'delete';
    return this;
  }

  set(valores: Linha): this {
    this.valores = valores;
    return this;
  }

  private filtrar(): Linha[] {
    return this.tabela.linhas.filter((l) => this.filtros.every((c) => c(l)));
  }

  async getMany(): Promise<Linha[]> {
    this.tabela.consultas.push(this.ordenacao ? `getMany:${this.ordenacao.campo}` : 'getMany');
    const achadas = this.filtrar().map((l) => ({ ...l }));
    const ordenacao = this.ordenacao;
    if (ordenacao) {
      achadas.sort((a, b) =>
        ordenacao.direcao === 'ASC'
          ? String(a[ordenacao.campo]).localeCompare(String(b[ordenacao.campo]))
          : String(b[ordenacao.campo]).localeCompare(String(a[ordenacao.campo])),
      );
    }
    return achadas;
  }

  /** Como no Postgres: alias selecionado do mesmo jeito que a coluna. */
  async getRawMany<T>(): Promise<T[]> {
    this.tabela.consultas.push('getRawMany');
    const linhas = this.filtrar();
    const selecionado = this.selecao[0];
    return (selecionado ? linhas.map((l) => l[selecionado]) : linhas) as T[];
  }

  async getOne(): Promise<Linha | null> {
    this.tabela.consultas.push('getOne');
    const primeira = this.filtrar()[0];
    return primeira ? { ...primeira } : null;
  }

  async getManyAndCount(): Promise<[Linha[], number]> {
    const linhas = await this.getMany();
    return [linhas, linhas.length];
  }

  async execute(): Promise<{ affected: number; raw: unknown[] }> {
    const aoConfirmar = (this.tabela as { banco?: BancoFalso }).banco?.usarAlvoConversa;
    const alvo = this.tabela.alvo || (aoConfirmar ? this.entidade : '');
    if (!alvo) {
      throw new Error('createQueryBuilder().update()/delete() precisa da entidade alvo');
    }
    const alvos = this.filtrar();
    if (this.tipo === 'delete') {
      this.tabela.linhas = this.tabela.linhas.filter((l) => !alvos.includes(l));
      return { affected: alvos.length, raw: [] };
    }
    for (const linha of alvos) {
      for (const [k, v] of Object.entries(this.valores)) {
        linha[k] = typeof v === 'function' ? (v as () => unknown)() : v;
      }
    }
    return { affected: alvos.length, raw: [] };
  }
}

export class BancoFalso {
  /**
   * true: aceita update()/delete() sem entidade, como se o alvo fosse a
   * entidade da consulta. Nao faz isso por padrao: o TypeORM real lanca erro.
   */
  usarAlvoConversa = false;
  readonly tabelas = new Map<string, TabelaFalsa>();

  constructor(entidades: (string | object)[] = []) {
    for (const entidade of entidades.length ? entidades : ['usuario', 'sessao', 'csrf_token']) {
      this.registrar(entidade);
    }
  }

  private registrar(entidade: string | object): TabelaFalsa {
    const nome = (
      typeof entidade === 'string'
        ? entidade
        : ((entidade as { tableName?: string }).tableName ??
          (entidade as { name?: string }).name ??
          '')
    ).toLowerCase();
    let tabela = this.tabelas.get(nome);
    if (!tabela) {
      tabela = new TabelaFalsa(this);
      tabela.entidade = nome;
      this.tabelas.set(nome, tabela);
    }
    return tabela;
  }

  /** Linhas da tabela informada (nome da entidade ou da tabela). */
  tabela(nome: string | object): TabelaFalsa {
    return this.registrar(nome);
  }

  getRepository(entidade: object): Repository<ObjectLiteral> {
    const tabela = this.registrar(entidade);
    const reposit = {
      insert: (dados: Linha | Linha[]) => tabela.insert(dados),
      findOne: (opcoes: { where?: Linha; order?: Record<string, 'ASC' | 'DESC'> }) =>
        tabela.findOne(opcoes),
      update: (criterio: Linha, valores: Linha) =>
        new ConsultaFalsa(tabela, tabela.entidade).where('', criterio).set(valores).execute(),
      createQueryBuilder: (alias?: string) => {
        void alias;
        return new ConsultaFalsa(tabela, tabela.entidade);
      },
    };
    return reposit as unknown as Repository<ObjectLiteral>;
  }

  origem(): Origem {
    return { obter: () => this as unknown as DataSource };
  }
}
