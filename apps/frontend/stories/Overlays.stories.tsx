import { useState } from 'react';
import { Button } from '@/shared/ui/primitives/button';
import { AlertDialog, Dialog, Popover, Sheet, Tooltip } from '@/shared/ui/overlays/overlays';
import { Board, Sample } from './Board';
export default { title: 'Overlays/Panels', tags: ['autodocs'] };
const content = {
  title: 'Visualização',
  description: 'Confira as informações antes de continuar.',
};
export const DialogExample = {
  name: 'Dialog',
  render: () => (
    <Dialog trigger={<Button>Abrir diálogo</Button>} {...content}>
      <p>Use a tecla Escape para fechar e retornar ao botão de origem.</p>
    </Dialog>
  ),
};
function Confirmation() {
  const [done, setDone] = useState(false);
  return (
    <>
      <AlertDialog
        trigger={<Button variant="destructive">Descartar</Button>}
        title="Descartar alterações?"
        description="Esta ação não pode ser desfeita."
        confirmLabel="Confirmar"
        onConfirm={() => setDone(true)}
      />
      <output>{done ? 'Confirmação recebida' : ''}</output>
    </>
  );
}
export const AlertDialogExample = { name: 'AlertDialog', render: () => <Confirmation /> };
export const SheetExample = {
  name: 'Sheet',
  render: () => (
    <Sheet trigger={<Button variant="outline">Abrir painel</Button>} {...content}>
      {Array.from({ length: 8 }, (_, i) => (
        <p className="mb-4" key={i}>
          Seção {i + 1}. Este texto demonstra como o conteúdo longo se adapta a espaços menores e à
          ampliação.
        </p>
      ))}
    </Sheet>
  ),
};
export const PopoverExample = {
  name: 'Popover',
  render: () => <Popover trigger={<Button variant="outline">Mais detalhes</Button>} {...content} />,
};
export const TooltipExample = {
  name: 'Tooltip',
  render: () => (
    <Tooltip
      trigger={<Button variant="outline">Ajuda</Button>}
      text="Consulte as orientações disponíveis."
    />
  ),
};
export const Conjunto = {
  render: () => (
    <Board
      title="Sobreposições"
      description="Teste a abertura, a navegação por teclado e o retorno do foco."
    >
      <Sample title="Janelas e painéis">
        <div className="samples">
          {DialogExample.render()}
          {AlertDialogExample.render()}
          {SheetExample.render()}
          {PopoverExample.render()}
          {TooltipExample.render()}
        </div>
      </Sample>
    </Board>
  ),
};
