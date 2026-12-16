import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { generating } from './evidence';

function inventory() {
  const root = '../../docs/frontend/evidence';
  const hash = createHash('sha256');
  for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()) {
    const path = join(root, name);
    const stats = statSync(path);
    if (stats.isFile()) hash.update(name).update(String(stats.mtimeMs)).update(readFileSync(path));
  }
  return hash.digest('hex');
}
export default function preserve() {
  if (generating) return;
  const initial = inventory();
  return () => {
    if (inventory() !== initial)
      throw new Error(
        'Os testes alteraram evidências documentais. Use npm run evidence para gerá-las.',
      );
  };
}
