import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { validarAmbiente } from '../src/common/config/env';

/**
 * Regressao de configuracao: o `.env.example` e versionado e serve de unica
 * documentacao das variaveis. Se ele divergir do codigo, quem clona o projeto
 * sobe a API com ambiente invalido.
 */
const RAIZ = path.join(__dirname, '..');

/** Nomes exigidos/aceitos pelo schema de `src/common/config/env.ts`. */
function variaveisDoCodigo(): string[] {
  const fonte = fs.readFileSync(path.join(RAIZ, 'src', 'common', 'config', 'env.ts'), 'utf8');
  const nomes = new Set<string>();
  // O bloco `const schema = z.object({...})` e lido linha a linha: a entrada
  // vai da chave ate a linha que volta ao nivel da chave (valores multilinha
  // como `COOKIE_SEGURO` continuam indentados).
  const linhas = fonte.split(/\r?\n/);
  const inicio = linhas.findIndex((linha) => linha.includes('const schema = z.object({'));
  for (let indice = inicio + 1; indice < linhas.length; indice += 1) {
    const linha = linhas[indice] ?? '';
    if (/^\}\);/.test(linha)) {
      break;
    }
    const chave = /^[ \t]{2}([A-Z0-9_]{3,}):/.exec(linha);
    if (!chave) {
      continue;
    }
    let corpo = linha;
    for (let seguinte = indice + 1; seguinte < linhas.length; seguinte += 1) {
      const continuacao = linhas[seguinte] ?? '';
      if (/^[ \t]{3,}\S/.test(continuacao)) {
        corpo += `\n${continuacao}`;
      } else {
        break;
      }
    }
    // C9: uma variavel com `.optional()` nao precisa estar no exemplo (ela
    // deriva de outra); as demais precisam, sem sobra e sem falta.
    if (corpo.includes('.optional()')) {
      continue;
    }
    nomes.add(chave[1] as string);
  }
  return [...nomes].sort();
}

/** Variaveis lidas em outros pontos do codigo (scripts, prisma, testes). */
function variaveisForaDoSchema(): string[] {
  const nomes = new Set<string>();
  // Variaveis opcionais no schema (`.optional()`) derivam de outra e nao
  // precisam estar no exemplo — a mesma regra da extracao do schema.
  const opcionais = new Set<string>();
  const fonteEnv = fs.readFileSync(path.join(RAIZ, 'src', 'common', 'config', 'env.ts'), 'utf8');
  for (const achado of fonteEnv.matchAll(/^[ \t]{2}([A-Z0-9_]{3,}):[\s\S]*?\.optional\(\)/gm)) {
    opcionais.add(achado[1] as string);
  }
  for (const dir of ['src', 'prisma', 'test', 'scripts']) {
    const caminho = path.join(RAIZ, dir);
    if (!fs.existsSync(caminho)) {
      continue;
    }
    for (const arquivo of fs.readdirSync(caminho, { recursive: true }) as string[]) {
      if (!arquivo.endsWith('.ts')) {
        continue;
      }
      const fonte = fs.readFileSync(path.join(caminho, arquivo), 'utf8');
      for (const achado of fonte.matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
        if (!opcionais.has(achado[1] as string)) {
          nomes.add(achado[1] as string);
        }
      }
    }
  }
  return [...nomes].sort();
}

function variaveisDoExemplo(): string[] {
  const linhas = fs.readFileSync(path.join(RAIZ, '.env.example'), 'utf8').split(/\r?\n/);
  const nomes = new Set<string>();
  for (const linha of linhas) {
    const achado = /^([A-Z0-9_]+)=/.exec(linha);
    if (achado) {
      nomes.add(achado[1] as string);
    }
  }
  return [...nomes].sort();
}

describe('.env.example', () => {
  it('sobe uma instalacao nova: o proprio exemplo passa na validacao', () => {
    // Quem clona copia o arquivo e roda. Se o exemplo nao validar, ninguem sobe
    // (era o caso com SESSION_SECRET === CSRF_SECRET).
    const ambiente: NodeJS.ProcessEnv = {};
    for (const linha of fs.readFileSync(path.join(RAIZ, '.env.example'), 'utf8').split(/\r?\n/)) {
      const par = /^([A-Z0-9_]+)=(.*)$/.exec(linha);
      if (par) {
        ambiente[par[1] as string] = par[2] as string;
      }
    }

    const configuracao = validarAmbiente(ambiente);
    expect(configuracao.sessionSecret).not.toBe(configuracao.csrfSecret);
    expect(configuracao.sessionSecret.length).toBeGreaterThanOrEqual(16);
    expect(configuracao.csrfSecret.length).toBeGreaterThanOrEqual(16);
  });

  it('lista exatamente as variaveis que o codigo exige', () => {
    const doSchema = new Set(variaveisDoCodigo());
    doSchema.add('PORT');
    const esperadas = [...new Set([...doSchema, ...variaveisForaDoSchema()])].sort();
    expect(variaveisDoExemplo()).toEqual(esperadas);
  });

  it('usa os nomes reais dos segredos e nunca valores reais', () => {
    const conteudo = fs.readFileSync(path.join(RAIZ, '.env.example'), 'utf8');
    expect(conteudo).toMatch(/^SESSION_SECRET=/m);
    expect(conteudo).toMatch(/^CSRF_SECRET=/m);
    expect(conteudo).not.toMatch(/SESSAO_SEGREDO|CSRF_SEGREDO/);
    // Senhas de exemplo precisam ser obvias, nunca credenciais reais.
    for (const url of conteudo.matchAll(/postgresql:\/\/([^@]+)@/g)) {
      expect(url[1]).toMatch(/troque-esta-senha/);
    }
  });
});
