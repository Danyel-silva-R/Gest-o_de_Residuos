import { Portal } from './citizen/Portal';
import { active } from './citizen/fixtures';
import { RequestStatusBadge, RequestTimeline, situations } from '@/areas/citizen/Requests';

export default { title: 'Citizen', parameters: { layout: 'fullscreen' } };
export const Inicio = () => <Portal />;
export const FluxoCompleto = () => <Portal />;
export const SemPedidos = () => <Portal state="empty" />;
export const Nova = () => <Portal path="solicitacoes/nova" />;
export const Solicitacoes = () => <Portal path="solicitacoes" />;
export const Detalhes = () => <Portal path="solicitacoes/ativo" />;
export const Historico = () => <Portal path="historico" />;
export const Disponibilidade = () => <Portal path="disponibilidade" />;
export const Disponivel = () => <Portal path="disponibilidade" level="available" />;
export const Indisponivel = () => <Portal path="disponibilidade" level="unavailable" />;
export const Desconhecida = () => <Portal path="disponibilidade" level="unknown" />;
export const Cronograma = () => <Portal path="cronograma" />;
export const SemLimpeza = () => <Portal path="cronograma" state="empty" />;
export const FalhaCronograma = () => <Portal path="cronograma" state="error" />;
export const Perfil = () => <Portal path="perfil" />;
export const Carregando = () => <Portal path="solicitacoes" state="loading" />;
export const Falha = () => <Portal path="solicitacoes" state="error" />;
export const Vazio = () => <Portal path="solicitacoes" state="empty" />;
export const HistoricoVazio = () => <Portal path="historico" state="empty" />;
export const HistoricoErro = () => <Portal path="historico" state="error" />;
export const Processamento = () => <Portal path="solicitacoes/ativo" feedback="processing" />;
export const ErroAcao = () => <Portal path="solicitacoes/ativo" feedback="failure" />;
export const SucessoAcao = () => <Portal path="solicitacoes/ativo" feedback="success" />;
export const Componentes = () => (
  <main className="cp-stack p-6">
    <h1>Demonstração de situações e eventos</h1>
    <div className="cp-row">
      {situations.map(([status]) => (
        <RequestStatusBadge key={status} status={status} />
      ))}
      <RequestStatusBadge />
    </div>
    <RequestTimeline events={active.events} />
    <RequestTimeline />
  </main>
);
