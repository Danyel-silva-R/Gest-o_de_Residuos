import fs from 'node:fs';
import path from 'node:path';

/**
 * Le o token de recuperacao entregue fora de producao (P-03 / C1).
 *
 * O token nunca sai por HTTP: em desenvolvimento ele vira um arquivo
 * `tmp/recuperacao/recuperacao-<hmac do e-mail>.txt`, que faz o papel do
 * e-mail ate existir um provedor. O nome do arquivo e derivado do e-mail.
 */
export function lerTokenEntregue(email: string): string {
  const pasta = path.join(process.cwd(), 'tmp', 'recuperacao');
  const eMail = email.trim().toLowerCase();
  const arquivos = fs.existsSync(pasta) ? fs.readdirSync(pasta) : [];

  // Um arquivo por pedido recente; le o que contiver o e-mail normalizado na
  // primeira linha (o nome e o HMAC, por isso comparamos o conteudo).
  const candidatos = arquivos
    .filter((arquivo) => arquivo.startsWith('recuperacao-'))
    .map((arquivo) => path.join(pasta, arquivo))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);

  for (const arquivo of candidatos) {
    const conteudo = fs.readFileSync(arquivo, 'utf8');
    const para = /^Para: (.+)$/m.exec(conteudo);
    if (para && String(para[1]).trim().toLowerCase() === eMail) {
      const token = /^Token: (.+)$/m.exec(conteudo);
      if (token) {
        return String(token[1]).trim();
      }
    }
  }
  throw new Error(`nenhum token entregue para ${email} em ${pasta}`);
}
