import { ArrowRight, Plus, Search, Trash2 } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, IconButton } from '@/shared/ui/primitives/button';
import { Board, Sample } from './Board';

export default {
  title: 'Primitives/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
    },
    size: { control: 'radio', options: ['sm', 'md', 'lg', 'icon'] },
  },
} satisfies Meta<typeof Button>;
export const Variantes = {
  render: () => (
    <Board title="Botões" description="Ações, hierarquia visual e estados de interação.">
      <Sample title="Variantes">
        <div className="samples">
          <Button>Principal</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="ghost">Discreto</Button>
          <Button variant="destructive">
            <Trash2 />
            Excluir
          </Button>
          <Button variant="link">Link</Button>
        </div>
      </Sample>
      <Sample title="Tamanhos e ícones">
        <div className="samples">
          <Button size="sm">Pequeno</Button>
          <Button>
            <Plus />
            Médio
          </Button>
          <Button size="lg">
            Grande <ArrowRight />
          </Button>
          <IconButton variant="outline" label="Pesquisar">
            <Search />
          </IconButton>
        </div>
      </Sample>
      <Sample title="Estados">
        <div className="samples">
          <Button loading>Salvar</Button>
          <Button disabled>Indisponível</Button>
          <Button variant="outline">Voltar à seleção anterior</Button>
        </div>
      </Sample>
    </Board>
  ),
};
export const Controls: StoryObj<typeof Button> = {
  args: { children: 'Continuar', variant: 'primary', size: 'md', loading: false, disabled: false },
};
export const IconButtonExample = {
  name: 'IconButton',
  render: () => (
    <IconButton label="Pesquisar">
      <Search />
    </IconButton>
  ),
};
