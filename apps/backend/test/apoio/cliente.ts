import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarAplicacao } from '../../src/bootstrap';
import { bancoAdmin, fecharBancoAdmin } from './banco';

export interface ClienteDeTeste {
  app: INestApplication;
  fechar(): Promise<void>;
}

/** Sobe a aplicacao identica a producao, mas sobre o banco de teste. */
export async function subirAplicacao(): Promise<INestApplication> {
  const app = await criarAplicacao();
  await app.init();
  return app;
}

export async function fecharAplicacao(app: INestApplication): Promise<void> {
  await app.close();
  await fecharBancoAdmin();
}

/**
 * Cliente HTTP que guarda os cookies entre chamadas (como o navegador) e
 * reenvia o CSRF no cabecalho — o fluxo real do front-end.
 */
export class Navegador {
  private cookies = new Map<string, string>();

  constructor(private readonly app: INestApplication) {}

  private cabecalhoCookie(): string {
    return [...this.cookies.entries()].map(([nome, valor]) => `${nome}=${valor}`).join('; ');
  }

  private guardarCookies(resposta: request.Response): void {
    const brutos = resposta.headers['set-cookie'];
    const lista = Array.isArray(brutos) ? brutos : brutos ? [brutos] : [];
    for (const bruto of lista) {
      const [par, ...atributos] = bruto.split(';');
      if (!par) {
        continue;
      }
      const [nome, ...resto] = par.split('=');
      if (!nome) {
        continue;
      }
      const valor = resto.join('=');
      if (atributos.some((a: string) => a.trim().toLowerCase().startsWith('max-age=0'))) {
        this.cookies.delete(nome.trim());
      } else {
        this.cookies.set(nome.trim(), valor);
      }
    }
  }

  cookie(nome: string): string | undefined {
    return this.cookies.get(nome);
  }

  /** Injeta um cookie como o navegador faria (usado para forjar/replay). */
  definirCookie(nome: string, valor: string): void {
    this.cookies.set(nome, valor);
  }

  async pegarCsrf(): Promise<string> {
    await request(this.app.getHttpServer())
      .get('/api/v1/auth/csrf')
      .set('Cookie', this.cabecalhoCookie())
      .expect(200)
      .then((resposta) => this.guardarCookies(resposta));
    return this.cookies.get('csrf') ?? '';
  }

  async get(caminho: string): Promise<request.Response> {
    const resposta = await request(this.app.getHttpServer())
      .get(caminho)
      .set('Cookie', this.cabecalhoCookie());
    this.guardarCookies(resposta);
    return resposta;
  }

  async post(caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}) {
    const resposta = await request(this.app.getHttpServer())
      .post(caminho)
      .set('Cookie', this.cabecalhoCookie())
      .set(cabecalhos)
      .send(corpo as object);
    this.guardarCookies(resposta);
    return resposta;
  }

  /** POST com o token CSRF do cookie `csrf` (fluxo normal do front). */
  async postComCsrf(caminho: string, corpo?: unknown) {
    const token = this.cookies.get('csrf') ?? (await this.pegarCsrf());
    return this.post(caminho, corpo, { 'X-CSRF-Token': token });
  }
}

export { bancoAdmin };
