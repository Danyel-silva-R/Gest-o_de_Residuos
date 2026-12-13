import 'reflect-metadata';
import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { carregarEnv } from '../src/config/env';
import { logger } from '../src/config/logger';
import { AppDataSource } from '../src/db/data-source';
import { ConfiguracaoOrganizacao } from '../src/db/entidades/configuracao-organizacao.entidade';
import { MembroOrganizacao } from '../src/db/entidades/membro-organizacao.entidade';
import { Organizacao } from '../src/db/entidades/organizacao.entidade';
import { Usuario } from '../src/db/entidades/usuario.entidade';
import { mascararEmail } from '../src/core/logs/mascaramento';
import { gerarId, slugificar } from '../src/core/sessao/aleatorio';
import { gerarHashSenha } from '../src/core/sessao/senha';

/**
 * Cria uma organizacao ativa com um administrador. A senha e digitada no
 * terminal (nunca argumento, nunca padrao no codigo) e confirmada duas vezes.
 *
 * Uso: npm run criar-admin
 *      npm run criar-admin -- --nome-organizacao "Secretaria de Meio Ambiente"
 * Sem --senha: a senha nunca vem por parametro para nao ficar no historico.
 */

interface OpcoesCli {
  nomeOrganizacao: string | null;
  nomeAdmin: string | null;
  email: string | null;
}

function lerArgumentos(argv: string[]): OpcoesCli {
  const opcoes: OpcoesCli = { nomeOrganizacao: null, nomeAdmin: null, email: null };
  for (let i = 0; i < argv.length; i += 1) {
    const atual = argv[i];
    const proximo = argv[i + 1];
    if (atual === '--senha' || atual?.startsWith('--senha=')) {
      throw new Error('A senha nunca vem por argumento. Ela e digitada no terminal.');
    }
    if (!proximo) {
      continue;
    }
    if (atual === '--nome-organizacao') {
      opcoes.nomeOrganizacao = proximo;
    } else if (atual === '--nome-admin') {
      opcoes.nomeAdmin = proximo;
    } else if (atual === '--email') {
      opcoes.email = proximo;
    }
  }
  return opcoes;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Leitura de linha propria. A `question()` do readline/promises consome as
 * linhas com o stdin canalizado (od - file | npm run criar-admin): a segunda
 * pergunta recebe vazio e o terminal fecha. Aqui a linha vem de um unico
 * `line` do terminal (ou do `question` quando ha TTY).
 */
class Terminal {
  private readonly demandas: ((linha: string) => void)[] = [];
  private readonly sobra: string[] = [];
  private encerrado = false;
  private readonly entrada: ReturnType<typeof createInterface>;

  constructor(entrada: ReturnType<typeof createInterface>) {
    this.entrada = entrada;
    entrada.on('line', (linha) => {
      const demanda = this.demandas.shift();
      if (demanda) {
        demanda(linha);
      } else {
        this.sobra.push(linha);
      }
    });
    entrada.on('close', () => {
      this.encerrado = true;
      for (const demanda of this.demandas.splice(0)) {
        demanda('');
      }
    });
  }

  ler(texto: string): Promise<string> {
    stdout.write(texto);
    if (!stdin.isTTY) {
      const pronta = this.sobra.shift();
      if (pronta !== undefined) {
        return Promise.resolve(pronta);
      }
    }
    if (this.encerrado) {
      return Promise.resolve('');
    }
    return new Promise<string>((resolver) => {
      this.demandas.push((linha) => resolver(linha));
    });
  }

  fechar(): void {
    this.entrada.close();
  }
}

async function perguntar(terminal: Terminal, texto: string, padrao = ''): Promise<string> {
  const resposta = (await terminal.ler(`${texto}${padrao ? ` [${padrao}]` : ''}: `)).trim();
  return resposta || padrao;
}

async function perguntarSenha(terminal: Terminal, texto: string): Promise<string> {
  if (!stdin.isTTY) {
    return (await terminal.ler(texto)).trim();
  }
  // Leitura sem eco: a senha nao aparece na tela nem no historico.
  stdout.write(texto);
  stdin.setRawMode?.(true);
  stdin.resume();
  let senha = '';
  return new Promise<string>((resolver) => {
    const aoDigitar = (buf: Buffer) => {
      for (const byte of buf) {
        const caractere = byte.toString();
        if (caractere === '\r' || caractere === '\n') {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.removeListener('data', aoDigitar);
          stdout.write('\n');
          resolver(senha);
          return;
        }
        if (byte === 3) {
          stdin.setRawMode?.(false);
          stdout.write('\n');
          process.exit(130);
        }
        if (byte === 127 || byte === 8) {
          senha = senha.slice(0, -1);
        } else {
          senha += caractere;
        }
      }
    };
    stdin.on('data', aoDigitar);
  });
}

async function principal(): Promise<void> {
  const ambiente = carregarEnv();
  const opcoes = lerArgumentos(process.argv.slice(2));
  const terminal = new Terminal(createInterface({ input: stdin, output: stdout }));

  try {
    const nomeOrganizacao = await perguntar(
      terminal,
      'Nome da organizacao',
      opcoes.nomeOrganizacao ?? 'Secretaria Municipal de Meio Ambiente',
    );
    const nomeAdmin = await perguntar(
      terminal,
      'Nome do administrador',
      opcoes.nomeAdmin ?? 'Administrador',
    );
    let email = opcoes.email ?? '';
    while (!EMAIL.test(email)) {
      if (email) {
        logger().warn({ email: mascararEmail(email) }, 'e-mail invalido, pedindo de novo');
      }
      email = (await terminal.ler('E-mail do administrador: ')).trim().toLowerCase();
    }
    const senha = await perguntarSenha(terminal, 'Senha do administrador (minimo 8 caracteres): ');
    if (senha.length < 8) {
      throw new Error('Senha com menos de 8 caracteres.');
    }
    const confirmacao = await perguntarSenha(terminal, 'Confirme a senha: ');
    if (senha !== confirmacao) {
      throw new Error('As senhas nao coincidem.');
    }

    await AppDataSource.initialize();
    const usuarioRepo = AppDataSource.getRepository(Usuario);
    if (await usuarioRepo.findOne({ where: { email } })) {
      throw new Error('Ja existe uma conta com este e-mail; nada foi criado.');
    }

    const organizacaoId = gerarId();
    await AppDataSource.getRepository(Organizacao).insert({
      id: organizacaoId,
      nome: nomeOrganizacao,
      slug: `${slugificar(nomeOrganizacao)}-${organizacaoId.slice(0, 8)}`,
      descricao: null,
      municipios: ['Breu Branco', 'Tucurui'],
      fusoHorario: 'America/Sao_Paulo',
      ativa: true,
      servicoPublico: true,
    });
    await AppDataSource.getRepository(ConfiguracaoOrganizacao).insert({
      organizacaoId,
      telefone: null,
      email: null,
      horarioAtendimento: null,
      prazoDias: '2',
      prorrogacaoDias: '1',
    });

    const usuarioId = gerarId();
    await usuarioRepo.insert({
      id: usuarioId,
      nome: nomeAdmin,
      email,
      senhaHash: await gerarHashSenha(senha, ambiente.argon2),
      telefone: null,
      cpf: null,
      situacao: 'ativo',
      versaoSessao: 0,
      ultimoAcessoEm: null,
    });
    await AppDataSource.getRepository(MembroOrganizacao).insert({
      organizacaoId,
      id: gerarId(),
      usuarioId,
      papel: 'administrador',
      ativo: true,
      versaoVinculo: 1,
    });

    logger().info(
      { organizacaoId, usuarioId },
      `organizacao "${nomeOrganizacao}" e administrador criados`,
    );
    stdout.write(
      `Ok: organizacao ${organizacaoId} criada com o administrador ${usuarioId}. Faca login com o e-mail informado.\n`,
    );
  } finally {
    terminal.fechar();
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

principal().catch((erro: unknown) => {
  logger().error(
    { erro: erro instanceof Error ? erro.message : String(erro) },
    'criar-admin falhou',
  );
  process.exit(1);
});
