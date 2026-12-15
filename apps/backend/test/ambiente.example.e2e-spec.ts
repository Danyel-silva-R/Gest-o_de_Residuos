import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';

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
  for (const achado of fonte.matchAll(/^\s{2}([A-Z0-9_]{3,}):/gm)) {
    nomes.add(achado[1] as string);
  }
  return [...nomes].sort();
}

/** Variaveis lidas em outros pontos do codigo (scripts, prisma, testes). */
function variaveisForaDoSchema(): string[] {
  const nomes = new Set<string>();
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
        nomes.add(achado[1] as string);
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
