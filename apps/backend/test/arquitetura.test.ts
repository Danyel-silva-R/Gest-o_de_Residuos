import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(__dirname, '..', 'src');

function arquivosTs(pasta: string): string[] {
  const saida: string[] = [];
  for (const entrada of readdirSync(pasta)) {
    const caminho = join(pasta, entrada);
    if (statSync(caminho).isDirectory()) {
      saida.push(...arquivosTs(caminho));
    } else if (caminho.endsWith('.ts')) {
      saida.push(caminho);
    }
  }
  return saida;
}

describe('regras de arquitetura', () => {
  const arquivos = arquivosTs(RAIZ);

  it('process.env so e lido em src/config/env.ts', () => {
    const violadores = arquivos.filter(
      (a) => !a.endsWith(join('config', 'env.ts')) && /process\.env/.test(readFileSync(a, 'utf8')),
    );
    expect(violadores).toEqual([]);
  });

  it('synchronize do TypeORM nunca e ligado', () => {
    const violadores = arquivos.filter((a) => /synchronize:\s*true/.test(readFileSync(a, 'utf8')));
    expect(violadores).toEqual([]);
  });

  it('CORS com "*" nao aparece no codigo', () => {
    const violadores = arquivos.filter((a) => /origin:\s*['"]\*['"]/.test(readFileSync(a, 'utf8')));
    expect(violadores).toEqual([]);
  });
});
