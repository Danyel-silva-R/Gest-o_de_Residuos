import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Avatar } from '@/shared/ui/data-display/display';
import { ErrorState, Toast } from '@/shared/ui/feedback/feedback';
import { Checkbox, Input, Select } from '@/shared/ui/forms/fields';
import { DropdownMenu, Tabs } from '@/shared/ui/navigation/navigation';
import { AlertDialog, Dialog } from '@/shared/ui/overlays/overlays';
import { Button, IconButton } from '@/shared/ui/primitives/button';

it('mantém nome, tipo seguro e impede duplo envio', async () => {
  const onClick = vi.fn();
  render(
    <>
      <Button loading onClick={onClick}>
        Salvar
      </Button>
      <Button disabled onClick={onClick}>
        Cancelar
      </Button>
    </>,
  );
  const button = screen.getByRole('button', { name: 'Salvar' });
  expect(button).toHaveAttribute('type', 'button');
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toBeDisabled();
  await userEvent.dblClick(button);
  await userEvent.click(screen.getByText('Cancelar'));
  expect(onClick).not.toHaveBeenCalled();
});
it('nomeia ações sem texto e avatar sem imagem', () => {
  render(
    <>
      <IconButton label="Ajuda">?</IconButton>
      <Avatar name="Grupo Exemplo" />
    </>,
  );
  expect(screen.getByRole('button', { name: 'Ajuda' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'Grupo Exemplo' })).toHaveTextContent('GE');
});
it('relaciona rótulo, descrição e erro ao campo', async () => {
  render(<Input label="Nome" required description="Texto curto." error="Revise o nome." />);
  const field = screen.getByRole('textbox', { name: /Nome/ });
  expect(field).toBeRequired();
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('Texto curto. Erro: Revise o nome.');
  await userEvent.click(screen.getByText(/Nome \(/));
  expect(field).toHaveFocus();
});
it('alterna checkbox com espaço e mantém inativo o desabilitado', async () => {
  const user = userEvent.setup();
  render(
    <>
      <Checkbox label="Opção" />
      <Checkbox label="Bloqueada" disabled />
    </>,
  );
  await user.tab();
  await user.keyboard('[Space]');
  expect(screen.getByLabelText('Opção')).toBeChecked();
  expect(screen.getByLabelText('Bloqueada')).toBeDisabled();
});
it('seleciona uma opção com nome acessível', async () => {
  render(
    <Select label="Formato">
      <option>A</option>
      <option>B</option>
    </Select>,
  );
  const field = screen.getByRole('combobox', { name: 'Formato' });
  await userEvent.selectOptions(field, 'B');
  expect(field).toHaveValue('B');
});
it('abre, direciona o foco e retorna por Escape', async () => {
  const user = userEvent.setup();
  render(
    <Dialog trigger={<Button>Abrir</Button>} title="Detalhes" description="Leia os detalhes." />,
  );
  const trigger = screen.getByText('Abrir');
  await user.click(trigger);
  expect(screen.getByRole('dialog', { name: 'Detalhes' })).toHaveAccessibleDescription(
    'Leia os detalhes.',
  );
  expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveFocus());
});
it('prioriza cancelar e confirma somente por escolha explícita', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  render(
    <AlertDialog
      title="Descartar?"
      description="Ação irreversível"
      trigger={<Button>Iniciar</Button>}
      confirmLabel="Sim"
      onConfirm={onConfirm}
    />,
  );
  await user.click(screen.getByText('Iniciar'));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(screen.getByText('Cancelar')).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onConfirm).not.toHaveBeenCalled();
  await user.click(screen.getByText('Iniciar'));
  await user.click(screen.getByText('Sim'));
  expect(onConfirm).toHaveBeenCalledOnce();
});
it('abre o menu pelo teclado e seleciona uma ação', async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(<DropdownMenu label="Opções" items={[{ label: 'Copiar', onSelect: select }]} />);
  await user.tab();
  await user.keyboard('{ArrowDown}');
  await waitFor(() => expect(screen.getByRole('menuitem')).toHaveFocus());
  await user.keyboard('{Enter}');
  expect(select).toHaveBeenCalledOnce();
});
it('troca abas com setas e reflete seleção', async () => {
  const user = userEvent.setup();
  render(
    <Tabs
      label="Seções"
      items={[
        { label: 'A', value: 'a', content: 'Primeira' },
        { label: 'B', value: 'b', content: 'Segunda' },
      ]}
    />,
  );
  await user.tab();
  await user.keyboard('{ArrowRight}');
  await waitFor(() =>
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true'),
  );
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Segunda');
});
it('permite fechar um aviso explicitamente', async () => {
  const change = vi.fn();
  render(<Toast open onOpenChange={change} title="Info" description="Mensagem" />);
  screen.getByRole('button', { name: 'Fechar aviso' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(change).toHaveBeenCalledWith(false);
});
it('oferece nova tentativa com erro persistente', async () => {
  const retry = vi.fn();
  render(<ErrorState title="Erro" message="Falha" onRetry={retry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Falha');
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(retry).toHaveBeenCalledOnce();
});
