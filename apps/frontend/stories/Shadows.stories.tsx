import { Board, Sample } from './Board';
export default { title: 'Foundations/Shadows' };
export const Exemplos = {
  render: () => (
    <Board title="Shadows" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="samples">
          <div className="rounded-xl bg-surface p-5 shadow-card">Cartão</div>
          <div className="rounded-xl bg-surface p-5 shadow-dialog">Diálogo</div>
        </div>
      </Sample>
    </Board>
  ),
};
