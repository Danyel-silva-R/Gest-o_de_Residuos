import { Workspace } from './secretaria/Workspace';
import { example } from './secretaria/fixtures';
import { sample } from './secretaria/equipment';
import { StatusBadge, states } from '@/areas/secretaria/equipment/Status';
export default { title: 'Secretaria/Contêineres', parameters: { layout: 'fullscreen' } };
const area = 'conteineres';
const demo =
  (path = '', data = sample) =>
  () => <Workspace data={example} equipment={data} path={'/' + area + path} />;
export const Inventario = demo();
export const Detalhes = demo('/cedro');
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
export const Edicao = demo('/cedro/editar');
export const Historico = demo('/rio/historico');
export const HistoricoVazio = demo('/pinhal/historico');
export const Indisponivel = demo('/rio');
export const Restricoes = demo('/restricoes');
export const Parcial = demo('', {
  ...sample,
  conteineres: {
    rows: Array.isArray(sample.conteineres.rows) ? sample.conteineres.rows.slice(0, 2) : [],
    metrics: [
      { label: 'Total', value: 2 },
      { label: 'Disponíveis', value: null },
      { label: 'Reservados' },
      { label: 'Em uso', value: 'na' },
    ],
  },
});
