import { X } from 'lucide-react';
import { AlertDialog as Confirm, Dialog as Modal, Popover as Pop, Tooltip as Tip } from 'radix-ui';
import type { ReactElement, ReactNode } from 'react';
import { Button, IconButton } from '../primitives/button';

type Panel = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: ReactElement;
  title: string;
  description: string;
  children?: ReactNode;
};
function PanelDialog({
  trigger,
  title,
  description,
  children,
  sheet,
  open,
  onOpenChange,
}: Panel & { sheet?: boolean }) {
  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Trigger asChild>{trigger}</Modal.Trigger>
      <Modal.Portal>
        <Modal.Overlay className="ui-backdrop" />
        <Modal.Content className={'ui-popup ui-modal ' + (sheet ? 'ui-sheet' : '')}>
          <div className="flex items-start justify-between gap-2">
            <Modal.Title>{title}</Modal.Title>
            <Modal.Close asChild>
              <IconButton label="Fechar" variant="ghost">
                <X />
              </IconButton>
            </Modal.Close>
          </div>
          <Modal.Description className="mb-4 text-muted-foreground">
            {description}
          </Modal.Description>
          {children}
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
export function Dialog(props: Panel) {
  return <PanelDialog {...props} />;
}
export function Sheet(props: Panel) {
  return <PanelDialog {...props} sheet />;
}
export function AlertDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: Omit<Panel, 'children' | 'open' | 'onOpenChange'> & {
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <Confirm.Root>
      <Confirm.Trigger asChild>{trigger}</Confirm.Trigger>
      <Confirm.Portal>
        <Confirm.Overlay className="ui-backdrop" />
        <Confirm.Content className="ui-popup ui-modal">
          <Confirm.Title>{title}</Confirm.Title>
          <Confirm.Description className="my-4 text-muted-foreground">
            {description}
          </Confirm.Description>
          <div className="flex flex-wrap justify-end gap-3">
            <Confirm.Cancel asChild>
              <Button variant="outline">Cancelar</Button>
            </Confirm.Cancel>
            <Confirm.Action asChild>
              <Button variant="destructive" onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </Confirm.Action>
          </div>
        </Confirm.Content>
      </Confirm.Portal>
    </Confirm.Root>
  );
}
export function Popover({
  trigger,
  title,
  description,
  children,
}: Omit<Panel, 'open' | 'onOpenChange'>) {
  return (
    <Pop.Root>
      <Pop.Trigger asChild>{trigger}</Pop.Trigger>
      <Pop.Portal>
        <Pop.Content
          className="ui-popup max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-4"
          sideOffset={8}
          collisionPadding={12}
          aria-label={title}
        >
          <div className="flex items-center justify-between gap-2">
            <strong>{title}</strong>
            <Pop.Close asChild>
              <IconButton label="Fechar" variant="ghost">
                <X />
              </IconButton>
            </Pop.Close>
          </div>
          <p className="mb-2">{description}</p>
          {children}
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  );
}
export function Tooltip({ trigger, text }: { trigger: ReactElement; text: string }) {
  return (
    <Tip.Provider delayDuration={350}>
      <Tip.Root>
        <Tip.Trigger asChild>{trigger}</Tip.Trigger>
        <Tip.Portal>
          <Tip.Content className="ui-popup p-3" sideOffset={8} collisionPadding={12}>
            {text}
          </Tip.Content>
        </Tip.Portal>
      </Tip.Root>
    </Tip.Provider>
  );
}
