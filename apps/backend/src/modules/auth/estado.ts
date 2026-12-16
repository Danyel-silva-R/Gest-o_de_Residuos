import { createHmac, randomBytes, randomUUID } from 'node:crypto';

/** Contratos (adapters) de sessao, CSRF e token de recuperacao. */

export interface Sessao {
  id: string;
  usuarioId: string;
  /** Organizacao ativa no login: candidata na leitura, nunca autoridade (o vinculo/autoriza e conferido no banco). */
  tenantId?: string | null;
  criadaEm: Date;
  expiraEm: Date;
}

export interface ArmazemDeSessao {
  criar(usuarioId: string, ttlMs: number, tenantId?: string | null): Promise<Sessao>;
  ler(id: string): Promise<Sessao | null>;
  /**
   * `get` direto pela chave do cookie (O(1)); `null` quando nao existe.
   *
   * R3: o cookie carrega `HMAC-SHA256(SESSION_SECRET, id)` e o armazem indexa
   * a sessao por essa assinatura. A leitura e um `get`, nunca uma varredura das
   * sessoes vivas com um HMAC por sessao.
   */
  lerPorChave(chaveDeArmazenamento: string): Promise<Sessao | null>;
  /** Sessoes vivas do usuario, da mais antiga para a mais nova (teto por usuario). */
  sessoesDoUsuario(usuarioId: string): Sessao[];
  revogar(id: string): Promise<void>;
  revogarDoUsuario(usuarioId: string): Promise<number>;
  /** Identificadores vivos (a busca inversa HMAC -> id vive no service). */
  identificadores(): readonly string[];
  /** Limpa tudo (usado pelos testes; um adapter Redis pode ignorar). */
  limparTudo(): Promise<void>;
  /** Descarta o que ja venceu (timer do `PurgadorDeArmazens`). */
  purgar(): number;
}

export interface RegistroDeRecuperacao {
  token: string;
  usuarioId: string;
  expiraEm: Date;
}

export interface ArmazemDeRecuperacao {
  criar(usuarioId: string, ttlMs: number): Promise<RegistroDeRecuperacao>;
  /** Consumo atomico: o token vale UMA vez. */
  consumir(token: string): Promise<RegistroDeRecuperacao | null>;
  invalidarDoUsuario(usuarioId: string): Promise<number>;
  /** Tokens vivos (os testes usam como o e-mail entregaria o token). */
  identificadores(): readonly string[];
  limparTudo(): Promise<void>;
  purgar(): number;
}

export interface TentativaDeLogin {
  falhas: Date[];
  bloqueadoAte: Date | null;
}

/** Contador de falhas por chave. O service decide as chaves (C4). */
export interface ArmazemDeTentativas {
  ler(chave: string): Promise<TentativaDeLogin | null>;
  salvar(chave: string, tentativa: TentativaDeLogin): Promise<void>;
  limpar(chave: string): Promise<void>;
  /** Registra uma falha em cada chave e poda a janela (escrita unica). */
  registrarFalha(chaves: readonly string[], agora: Date, janelaMs: number): Promise<void>;
  purgar(): number;
}

/** Token opaco de 256 bits em base64url (cookie de sessao / recuperacao). */
function novoToken(): string {
  return randomBytes(32).toString('base64url');
}

export function novoId(): string {
  return randomUUID();
}

/** Armazem em memoria com TTL — o adapter pode ser trocado por Redis sem tocar no service. */
export class ArmazemEmMemoria<T extends { expiraEm: Date }> {
  private readonly itens = new Map<string, T>();

  constructor(private readonly agora: () => number = () => Date.now()) {}

  definir(chave: string, valor: T): void {
    this.itens.set(chave, valor);
  }

  obter(chave: string): T | null {
    const valor = this.itens.get(chave);
    if (!valor) {
      return null;
    }
    if (valor.expiraEm.getTime() <= this.agora()) {
      this.itens.delete(chave);
      return null;
    }
    return valor;
  }

  remover(chave: string): boolean {
    return this.itens.delete(chave);
  }

  /** Remove o que ja expirou (chamado de tempos em tempos). */
  purgar(): number {
    let removidos = 0;
    for (const [chave, valor] of this.itens) {
      if (valor.expiraEm.getTime() <= this.agora()) {
        this.itens.delete(chave);
        removidos += 1;
      }
    }
    return removidos;
  }

  get tamanho(): number {
    return this.itens.size;
  }

  identificadores(): string[] {
    return [...this.itens.keys()];
  }
}

export const ARMAZEM_DE_SESSAO = 'ARMAZEM_DE_SESSAO';
export const ARMAZEM_DE_TENTATIVAS = 'ARMAZEM_DE_TENTATIVAS';
export const ARMAZEM_DE_RECUPERACAO = 'ARMAZEM_DE_RECUPERACAO';

/**
 * Janela padrao do contador de falhas: igual ao default de
 * `LOGIN_JANELA_MINUTOS` (o login informa a janela configurada a cada escrita).
 */
const JANELA_DE_TENTATIVAS_MS = 5 * 60_000;

/**
 * Teto de chaves do contador em memoria. Cada chave e um e-mail ou um IP: 50
 * mil cobre um municipio inteiro sob ataque e gasta poucos MB (C5).
 */
const TETO_DE_TENTATIVAS = 50_000;

export const INTERVALO_DE_PURGA_MS = 60_000;

/**
 * Teto de sessoes vivas por usuario (R3).
 *
 * O login certo nao era limitado: um usuario registrado abria milhares de
 * sessoes. Com a purga, cada uma morreria no TTL — mas o TTL e de horas. Acima
 * do teto, a sessao MAIS ANTIGA daquele usuario e revogada (o aparelho mais
 * velho precisa logar de novo; os recentes continuam).
 */
export const MAX_SESSOES_POR_USUARIO = 10;

/**
 * Chave do indice da sessao (R3): o MESMO `HMAC-SHA256(segredo, id)` que vai no
 * cookie (`assinatura.ts`). O segredo e injetado na construcao do armazem — este
 * modulo nao le `env` (fica testavel sem configuracao de ambiente).
 */
export function assinaturaDeSessao(segredo: string): (id: string) => string {
  return (id: string) => createHmac('sha256', segredo).update(id).digest('base64url');
}

export class SessaoEmMemoria implements ArmazemDeSessao {
  private readonly itens = new ArmazemEmMemoria<Sessao>();
  /**
   * Indice chave-de-armazenamento -> id da sessao (R3).
   *
   * A chave e o HMAC que o cookie carrega (`SessaoService`), entao a leitura e
   * um `get` direto: antes cada requisicao listava as sessoes vivas e calculava
   * um HMAC por sessao (O(n) por pedido, sem teto de sessoes).
   */
  private readonly porChave = new Map<string, string>();

  /**
   * @param assinar funcao HMAC-SHA256(sessionSecret) que produz a chave do
   *   cookie. Default: o mesmo `IdentificadorDeSessao` que `SessaoService` usa,
   *   resolvido no primeiro uso (o `env` so vale depois do boot).
   */
  constructor(private readonly assinar: (id: string) => string = () => '') {}

  async criar(
    usuarioId: string,
    ttlMs: number,
    tenantId: string | null = null,
    chaveDeArmazenamento?: string,
  ): Promise<Sessao> {
    // R3: teto por usuario — o login certo nao acumula sessoes sem limite.
    const vivas = this.sessoesDoUsuario(usuarioId);
    for (const antiga of vivas.slice(0, Math.max(0, vivas.length - MAX_SESSOES_POR_USUARIO + 1))) {
      await this.revogar(antiga.id);
    }
    const criadaEm = new Date();
    const sessao: Sessao = {
      id: novoToken(),
      usuarioId,
      tenantId,
      criadaEm,
      expiraEm: new Date(criadaEm.getTime() + ttlMs),
    };
    this.itens.definir(sessao.id, sessao);
    // R3: o indice e a assinatura que o cookie vai carregar. Guardada aqui, ela
    // garante `lerPorChave` O(1) sem que o caller conheca o formato.
    const chave = chaveDeArmazenamento ?? this.assinar(sessao.id);
    if (chave !== null && chave.length > 0) {
      this.porChave.set(chave, sessao.id);
    }
    return sessao;
  }

  async ler(id: string): Promise<Sessao | null> {
    return this.itens.obter(id);
  }

  /** `get` direto pela assinatura do cookie: O(1), sem varredura (R3). */
  async lerPorChave(chaveDeArmazenamento: string): Promise<Sessao | null> {
    const id = this.porChave.get(chaveDeArmazenamento);
    if (id === undefined) {
      return null;
    }
    const sessao = await this.ler(id);
    if (!sessao) {
      this.porChave.delete(chaveDeArmazenamento);
    }
    return sessao;
  }

  async revogar(id: string): Promise<void> {
    this.esquecerIndices(id);
    this.itens.remover(id);
  }

  identificadores(): readonly string[] {
    return this.itens.identificadores();
  }

  /** Sessoes vivas do usuario, da mais antiga para a mais nova (teto por usuario). */
  sessoesDoUsuario(usuarioId: string): Sessao[] {
    return this.todas()
      .filter((sessao) => sessao.usuarioId === usuarioId)
      .sort((a, b) => a.criadaEm.getTime() - b.criadaEm.getTime());
  }

  async revogarDoUsuario(usuarioId: string): Promise<number> {
    let revogadas = 0;
    for (const sessao of this.todas()) {
      if (sessao.usuarioId === usuarioId && this.itens.remover(sessao.id)) {
        this.esquecerIndices(sessao.id);
        revogadas += 1;
      }
    }
    return revogadas;
  }

  /** Remove os indices que apontam para uma sessao que saiu do armazem. */
  private esquecerIndices(id: string): void {
    for (const [chave, apontado] of this.porChave) {
      if (apontado === id) {
        this.porChave.delete(chave);
      }
    }
  }

  async limparTudo(): Promise<void> {
    for (const id of this.itens.identificadores()) {
      this.itens.remover(id);
    }
    this.porChave.clear();
  }

  purgar(): number {
    const removidos = this.itens.purgar();
    if (removidos > 0) {
      // Indices de sessoes que expiraram saem junto: o mapa de chaves nunca
      // cresce com chaves mortas.
      const vivas = new Set(this.itens.identificadores());
      for (const [chave, id] of this.porChave) {
        if (!vivas.has(id)) {
          this.porChave.delete(chave);
        }
      }
    }
    return removidos;
  }

  private todas(): Sessao[] {
    return [...this.itens.identificadores()].map((id) => this.itens.obter(id)).filter(naoNulo);
  }
}

export class RecuperacaoEmMemoria implements ArmazemDeRecuperacao {
  identificadores(): readonly string[] {
    return this.itens.identificadores();
  }

  async limparTudo(): Promise<void> {
    for (const token of this.itens.identificadores()) {
      this.itens.remover(token);
    }
  }

  purgar(): number {
    return this.itens.purgar();
  }

  private readonly itens = new ArmazemEmMemoria<RegistroDeRecuperacao>();

  async criar(usuarioId: string, ttlMs: number): Promise<RegistroDeRecuperacao> {
    const registro: RegistroDeRecuperacao = {
      token: novoToken(),
      usuarioId,
      expiraEm: new Date(Date.now() + ttlMs),
    };
    this.itens.definir(registro.token, registro);
    return registro;
  }

  async consumir(token: string): Promise<RegistroDeRecuperacao | null> {
    const registro = this.itens.obter(token);
    if (!registro) {
      return null;
    }
    this.itens.remover(token);
    return registro;
  }

  async invalidarDoUsuario(usuarioId: string): Promise<number> {
    let removidos = 0;
    for (const id of [...this.itens.identificadores()]) {
      const registro = this.itens.obter(id);
      if (registro && registro.usuarioId === usuarioId && this.itens.remover(id)) {
        removidos += 1;
      }
    }
    return removidos;
  }
}

export class TentativasEmMemoria implements ArmazemDeTentativas {
  private readonly itens = new Map<string, TentativaDeLogin>();

  /**
   * @param agora relogio injetavel (testes)
   * @param teto maximo de chaves retidas: passou disso, sai a mais antiga
   */
  constructor(
    private readonly agora: () => number = () => Date.now(),
    private readonly teto: number = TETO_DE_TENTATIVAS,
    private readonly janelaMs: number = JANELA_DE_TENTATIVAS_MS,
  ) {}

  async ler(chave: string): Promise<TentativaDeLogin | null> {
    const registro = this.itens.get(chave);
    if (!registro) {
      return null;
    }
    // TTL na leitura: entrada sem falha recente (e sem bloqueio ativo) nao
    // conta mais nada e sai do mapa na hora (C5).
    const recentes = registro.falhas.filter(
      (data) => data.getTime() + this.janelaMs > this.agora(),
    );
    const bloqueioAtivo =
      registro.bloqueadoAte !== null && registro.bloqueadoAte.getTime() > this.agora();
    if (recentes.length === 0 && !bloqueioAtivo) {
      this.itens.delete(chave);
      return null;
    }
    return { falhas: recentes, bloqueadoAte: registro.bloqueadoAte };
  }

  async salvar(chave: string, tentativa: TentativaDeLogin): Promise<void> {
    this.itens.set(chave, tentativa);
    this.restringir();
  }

  async limpar(chave: string): Promise<void> {
    this.itens.delete(chave);
  }

  async registrarFalha(chaves: readonly string[], agora: Date, janelaMs: number): Promise<void> {
    const inicio = agora.getTime() - janelaMs;
    for (const chave of chaves) {
      const recentes = (this.itens.get(chave)?.falhas ?? []).filter(
        (data) => data.getTime() >= inicio,
      );
      this.itens.set(chave, { falhas: [...recentes, agora], bloqueadoAte: null });
    }
    this.restringir();
  }

  /** Remove as entradas vencidas (o timer do boot chama de tempos em tempos). */
  purgar(): number {
    let removidos = 0;
    for (const [chave, registro] of this.itens) {
      const viva =
        registro.falhas.some((data) => data.getTime() + this.janelaMs > this.agora()) ||
        (registro.bloqueadoAte !== null && registro.bloqueadoAte.getTime() > this.agora());
      if (!viva) {
        this.itens.delete(chave);
        removidos += 1;
      }
    }
    return removidos;
  }

  /** Usado pelos testes: contadores de uma execucao nao contaminam a seguinte. */
  async limparTudo(): Promise<void> {
    this.itens.clear();
  }

  get tamanho(): number {
    return this.itens.size;
  }

  /**
   * Teto de memoria: `Map` preserva a ordem de insercao, entao a primeira chave
   * e a mais antiga. Sem teto, e-mails rotativos enchem o processo (C5).
   */
  private restringir(): void {
    while (this.itens.size > this.teto) {
      const maisAntiga = this.itens.keys().next();
      if (maisAntiga.done) {
        return;
      }
      this.itens.delete(maisAntiga.value);
    }
  }
}

function naoNulo<T>(valor: T | null): valor is T {
  return valor !== null;
}
