import { Board, Sample } from './Board';
export default { title: 'Foundations/Radius' };
export const Exemplos = {
  render: () => (
    <Board title="Radius" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="samples">
          {['sm', 'lg', 'xl', '2xl', 'circle'].map((r) => (
            <span
              className="grid size-20 place-items-center border border-primary bg-accent text-accent-foreground"
              key={r}
              style={{ borderRadius: 'var(--radius-' + r + ')' }}
            >
              {r}
            </span>
          ))}
        </div>
      </Sample>
    </Board>
  ),
};
