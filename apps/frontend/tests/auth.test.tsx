import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, createMemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routes } from '@/app/router/routes';
import { AuthForm } from '@/areas/auth/AuthForm';
import type { Screen } from '@/areas/auth/validation';
import { PasswordInput } from '@/shared/ui/forms/PasswordInput';

function preview(name: Screen) {
  render(
    <MemoryRouter>
      <AuthForm screen={name} preview={{}} />
    </MemoryRouter>,
  );
  return userEvent.setup();
}
it.each([
  ['/login', 'Entrar', 2],
  ['/cadastro', 'Criar conta', 4],
  ['/recuperar-senha', 'Recuperar senha', 1],
  ['/redefinir-senha', 'Redefinir senha', 2],
] as const)('bloqueia envio inclusive por evento em %s', (path, title, count) => {
  const request = vi.spyOn(globalThis, 'fetch');
  const router = createMemoryRouter(routes, { initialEntries: [path + '?demo=true'] });
  render(<AppProviders router={router} />);
  const form = screen.getByRole('form', { name: title });
  expect(form.querySelectorAll('input:disabled')).toHaveLength(count);
  for (const button of within(form).getAllByRole('button')) expect(button).toBeDisabled();
  expect(screen.getByText('Serviço indisponível')).toBeVisible();
  expect(fireEvent.submit(form)).toBe(false);
  expect(request).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe(path);
  expect(screen.queryByText('Validação local concluída')).not.toBeInTheDocument();
});
it('navega entre formulários sem levar campos e move o foco ao conteúdo', async () => {
  const user = userEvent.setup();
  const router = createMemoryRouter(routes, { initialEntries: ['/login'] });
  render(<AppProviders router={router} />);
  for (const [link, path] of [
    ['Esqueci minha senha', '/recuperar-senha'],
    ['Voltar para entrar', '/login'],
    ['Criar conta', '/cadastro'],
  ] as const) {
    await user.click(screen.getByRole('link', { name: link }));
    expect(router.state.location.pathname).toBe(path);
    expect(screen.getByRole('main')).toHaveFocus();
  }
});
it('valida campos obrigatórios, foca o resumo e permite corrigir por teclado', async () => {
  const user = preview('signup');
  await user.type(screen.getByLabelText(/Nome completo/), '   ');
  await user.click(screen.getByRole('button', { name: 'Criar conta' }));
  const summary = screen.getByRole('alert');
  expect(summary).toHaveFocus();
  expect(within(summary).getAllByRole('button')).toHaveLength(4);
  await user.tab();
  await user.keyboard('{Enter}');
  const name = screen.getByLabelText(/Nome completo/);
  expect(name).toHaveFocus();
  expect(name).toHaveAttribute('aria-invalid', 'true');
  expect(name).toHaveAccessibleDescription('Erro: Informe seu nome completo.');
  await user.type(name, 'Teste');
  expect(name).not.toHaveAttribute('aria-invalid');
  expect(within(summary).getAllByRole('button')).toHaveLength(3);
});
it('preserva espaços da senha na comparação', async () => {
  const user = preview('reset');
  const password = screen.getByLabelText(/^Nova senha/);
  const repeat = screen.getByLabelText(/^Confirmar nova senha/);
  await user.type(password, ' x ');
  await user.type(repeat, 'x');
  const submit = screen.getByRole('button', { name: 'Confirmar nova senha' });
  await user.click(submit);
  expect(repeat).toHaveAccessibleDescription('Erro: As senhas não coincidem.');
  await user.clear(repeat);
  await user.type(repeat, ' x ');
  await user.click(submit);
  expect(screen.getByText('Validação local concluída')).toBeVisible();
  expect(password).toHaveValue(' x ');
  expect(repeat).toHaveAttribute('autocomplete', 'new-password');
});
it('recuperação verifica formato e não anuncia envio', async () => {
  const user = preview('recovery');
  const email = screen.getByLabelText(/^E-mail/);
  await user.type(email, 'invalido{Enter}');
  expect(email).toHaveAccessibleDescription(/Use um e-mail/);
  await user.clear(email);
  await user.type(email, 'teste@example.invalid{Enter}');
  expect(screen.getByText('Validação local concluída')).toBeVisible();
  expect(screen.queryByText('Solicitação recebida')).toBeNull();
});
it('login permite colar, revelar, ocultar e validar sem transmitir ou persistir', async () => {
  const user = preview('login');
  const request = vi.spyOn(globalThis, 'fetch');
  const storage = vi.spyOn(Storage.prototype, 'setItem');
  await user.type(screen.getByLabelText(/^E-mail/), 'teste@example.invalid');
  const password = screen.getByLabelText(/^Senha/);
  expect(password).toHaveAttribute('autocomplete', 'current-password');
  await user.click(password);
  await user.paste(' exemplo ');
  await user.tab();
  expect(screen.getByRole('button', { name: /Mostrar senha/ })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(password).toHaveAttribute('type', 'text');
  expect(password).toHaveValue(' exemplo ');
  await user.click(screen.getByRole('button', { name: /Ocultar senha/ }));
  expect(password).toHaveAttribute('type', 'password');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(screen.getByText('Validação local concluída')).toBeVisible();
  expect(storage).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
});
it('associa descrição e erro e desativa a alternância', () => {
  render(
    <PasswordInput
      disabled
      label="Código"
      autoComplete="new-password"
      description="Orientação"
      error="Confira o campo."
    />,
  );
  expect(screen.getByLabelText('Código')).toHaveAccessibleDescription(
    'Orientação Erro: Confira o campo.',
  );
  expect(screen.getByRole('button')).toBeDisabled();
});
it('apresenta processamento sem permitir reenvio', () => {
  render(
    <MemoryRouter>
      <AuthForm screen="recovery" preview={{ loading: true }} />
    </MemoryRouter>,
  );
  expect(screen.getByRole('button', { name: 'Processando…' })).toBeDisabled();
});
