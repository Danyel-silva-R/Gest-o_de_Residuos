import { Avatar, Badge, Card, Separator } from '@/shared/ui/data-display/display';
import { Board, Sample } from './Board';
export default { title: 'Data Display/Elements', tags: ['autodocs'] };
export const BadgeExample = {
  name: 'Badge',
  render: () => (
    <Board
      title="Identificação"
      description="Rótulos textuais para distinguir informações sem depender apenas da cor."
    >
      <Sample title="Básicos">
        <div className="samples">
          <Badge>Padrão</Badge>
          <Badge variant="secondary">Secundário</Badge>
          <Badge variant="outline">Contorno</Badge>
        </div>
      </Sample>
      <Sample title="Semânticos">
        <div className="samples">
          <Badge variant="success">Sucesso</Badge>
          <Badge variant="warning">Atenção</Badge>
          <Badge variant="destructive">Erro</Badge>
          <Badge variant="information">Informação</Badge>
          <Badge variant="purple">Roxo</Badge>
          <Badge variant="neutral">Neutro</Badge>
        </div>
      </Sample>
    </Board>
  ),
};
export const AvatarExample = { name: 'Avatar', render: () => <Avatar name="Equipe exemplo" /> };
export const SeparatorExample = {
  name: 'Separator',
  render: () => (
    <div className="stack">
      Primeiro bloco
      <Separator />
      Segundo bloco
    </div>
  ),
};
export const CardExample = {
  name: 'Card',
  render: () => (
    <Card>
      <h2>Superfície</h2>
      <p>Exemplo com conteúdo curto.</p>
    </Card>
  ),
};
