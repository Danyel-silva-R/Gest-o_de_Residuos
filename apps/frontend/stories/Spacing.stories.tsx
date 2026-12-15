import { Board, Sample } from './Board';
export default { title: 'Foundations/Spacing' };
export const Exemplos = {
  render: () => (
    <Board title="Spacing" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="stack">
          {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16].map((n) => (
            <div className="flex items-center gap-3" key={n}>
              <span
                className="h-4 bg-primary"
                style={{ width: 'calc(var(--spacing) * ' + n + ')' }}
              />
              {n} × 0,25 rem
            </div>
          ))}
        </div>
      </Sample>
    </Board>
  ),
};
