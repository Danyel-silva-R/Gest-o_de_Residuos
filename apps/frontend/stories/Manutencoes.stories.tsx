import { Workspace } from './secretaria/Workspace';
import { example } from './secretaria/fixtures';
import { sample } from './secretaria/equipment';
import { StatusBadge, states } from '@/areas/secretaria/equipment/Status';
export default { title: 'Secretaria/Manutenções', parameters: { layout: 'fullscreen' } };
const area = 'manutencoes';
const demo =
  (path = '', data = sample) =>
  () => <Workspace data={example} equipment={data} path={'/' + area + path} />;
export const Lista = demo();
export const Detalhes = demo('/m0');
export const Registro = demo('/novo');
export const Vazio = demo('', {
  ...sample,
  [area]: { rows: [], create: true, metrics: [{ label: 'Total', value: 0 }] },
});
export const Erro = demo('', { ...sample, [area]: { rows: 'error' } });
export const Carregamento = demo('', { ...sample, [area]: { rows: 'loading' } });
export const Situacoes = () => (
  <main className="sm-stack p-6">
    <h1>Situações de exemplo</h1>
    <div className="sm-row">
      {states[area].map(([status]) => (
        <StatusBadge key={status} area={area} status={status} />
      ))}
      <StatusBadge area={area} status="Outra" />
    </div>
  </main>
);
export const Processamento = demo('/m0', {
  ...sample,
  simulate: (signal) =>
    new Promise((resolve) =>
      signal.addEventListener('abort', () => resolve('failure'), { once: true }),
    ),
});
export const Falha = demo('/m0', { ...sample, simulate: async () => 'failure' });
export const Conflito = demo('/m0', { ...sample, simulate: async () => 'conflict' });
