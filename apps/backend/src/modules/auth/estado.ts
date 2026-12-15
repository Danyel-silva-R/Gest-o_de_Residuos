import { randomBytes, randomUUID } from 'node:crypto';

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
  revogar(id: string): Promise<void>;
  revogarDoUsuario(usuarioId: string): Promise<number>;
  /** Identificadores vivos (a busca inversa HMAC -> id vive no service). */
  identificadores(): readonly string[];
  /** Limpa tudo (usado pelos testes; um adapter Redis pode ignorar). */
  limparTudo(): Promise<void>;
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
}

export interface TentativaDeLogin {
  falhas: Date[];
  bloqueadoAte: Date | null;
}

export interface ArmazemDeTentativas {
  ler(chave: string): Promise<TentativaDeLogin | null>;
  salvar(chave: string, tentativa: TentativaDeLogin): Promise<void>;
  limpar(chave: string): Promise<void>;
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

export class SessaoEmMemoria implements ArmazemDeSessao {
  private readonly itens = new ArmazemEmMemoria<Sessao>();

  async criar(usuarioId: string, ttlMs: number, tenantId: string | null = null): Promise<Sessao> {
    const criadaEm = new Date();
    const sessao: Sessao = {
      id: novoToken(),
      usuarioId,
      tenantId,
      criadaEm,
      expiraEm: new Date(criadaEm.getTime() + ttlMs),
    };
    this.itens.definir(sessao.id, sessao);
    return sessao;
  }

  async ler(id: string): Promise<Sessao | null> {
    return this.itens.obter(id);
  }

  async revogar(id: string): Promise<void> {
    this.itens.remover(id);
  }

  identificadores(): readonly string[] {
    return this.itens.identificadores();
  }

  async revogarDoUsuario(usuarioId: string): Promise<number> {
    let revogadas = 0;
    for (const sessao of this.todas()) {
      if (sessao.usuarioId === usuarioId && this.itens.remover(sessao.id)) {
        revogadas += 1;
      }
    }
    return revogadas;
  }

  async limparTudo(): Promise<void> {
    for (const id of this.itens.identificadores()) {
      this.itens.remover(id);
    }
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

  async ler(chave: string): Promise<TentativaDeLogin | null> {
    return this.itens.get(chave) ?? null;
  }

  async salvar(chave: string, tentativa: TentativaDeLogin): Promise<void> {
    this.itens.set(chave, tentativa);
  }

  async limpar(chave: string): Promise<void> {
    this.itens.delete(chave);
  }
}

function naoNulo<T>(valor: T | null): valor is T {
  return valor !== null;
}
