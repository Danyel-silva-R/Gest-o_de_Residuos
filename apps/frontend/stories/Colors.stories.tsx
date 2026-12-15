import { Board, Sample } from './Board';
export default { title: 'Foundations/Colors' };
export const Exemplos = {
  render: () => (
    <Board title="Colors" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="tiles">
          {[
            'primary',
            'primary-hover',
            'primary-subtle',
            'foreground',
            'surface',
            'background',
            'success',
            'warning',
            'error',
            'information',
            'purple',
            'muted',
          ].map((token) => (
            <div key={token} className="flex items-center gap-3">
              <span
                className="size-12 rounded-lg border border-border"
                style={{ background: 'var(--' + token + ')' }}
              />
              <code>--{token}</code>
            </div>
          ))}
        </div>
      </Sample>
    </Board>
  ),
};
