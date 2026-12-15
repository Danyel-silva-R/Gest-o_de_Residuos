import { Board, Sample } from './Board';
export default { title: 'Foundations/Typography' };
export const Exemplos = {
  render: () => (
    <Board title="Typography" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="stack">
          {[
            'text-title',
            'text-page',
            'text-section',
            'text-card',
            'text-body',
            'text-button',
            'text-caption',
            'text-indicator',
          ].map((c) => (
            <p className={c} key={c}>
              Inter · {c}
            </p>
          ))}
        </div>
      </Sample>
    </Board>
  ),
};
