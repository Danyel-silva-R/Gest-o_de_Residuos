import { Check, Inbox, Leaf, Moon, Search, Sun } from 'lucide-react';
import { Board, Sample } from './Board';
export default { title: 'Foundations/Icons' };
export const Exemplos = {
  render: () => (
    <Board title="Icons" description="Tokens e recursos compartilhados da interface.">
      <Sample title="Amostras">
        <div className="samples">
          {[Leaf, Sun, Moon, Search, Check, Inbox].map((Icon, i) => (
            <Icon key={i} aria-hidden="true" />
          ))}
        </div>
      </Sample>
    </Board>
  ),
};
