import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Input } from '@/shared/ui/forms/fields';
import { PasswordInput } from '@/shared/ui/forms/PasswordInput';
import { Alert } from '@/shared/ui/feedback/feedback';
import { Button } from '@/shared/ui/primitives/button';
import { type Errors, type Screen, screens, validate } from './validation';

type Props = {
  screen: Screen;
  preview?: { loading?: boolean; message?: ReactNode; errors?: Errors };
};
export function AuthForm({ screen, preview }: Props) {
  const { title, hint, action, fields } = screens[screen];
  const [errors, setErrors] = useState<Errors>(preview?.errors ?? {});
  const [checked, setChecked] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const disabled = !preview || !!preview.loading;
  const issues = Object.entries(errors);
  useEffect(() => {
    if (checked) summary.current?.focus();
  }, [checked, errors]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    setErrors(validate(screen, new FormData(event.currentTarget)));
    setChecked(true);
  }
  return (
    <form
      className="auth-form"
      aria-labelledby="auth-title"
      noValidate
      method="dialog"
      onSubmit={submit}
      onInput={(event) => {
        if (checked || issues.length) {
          setChecked(false);
          const input = event.target;
          if (input instanceof HTMLInputElement) {
            const next = { ...errors };
            delete next[input.name as keyof Errors];
            if (input.name === 'password') delete next.confirmation;
            setErrors(next);
          }
        }
      }}
    >
      <div>
        <h1 id="auth-title">{title}</h1>
        <p className="mt-2 text-muted-foreground">{hint}</p>
      </div>
      {preview ? (
        preview.message
      ) : (
        <div className="auth-note">
          <Alert
            title="Serviço indisponível"
            description="Os campos estão desativados por enquanto. Nenhum dado será enviado."
          />
        </div>
      )}
      {issues.length > 0 && (
        <div ref={summary} role="alert" tabIndex={-1}>
          <strong>Confira os campos indicados</strong>
          <ul>
            {issues.map(([key, error]) => (
              <li key={key}>
                <button
                  className="text-link text-left"
                  type="button"
                  onClick={() => document.getElementById(key)?.focus()}
                >
                  {error}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {checked && !issues.length && (
        <div ref={summary} tabIndex={-1}>
          <Alert title="Validação local concluída" description="Demonstração sem envio de dados." />
        </div>
      )}
      {fields.map((name) => {
        const props = { id: name, name, required: true, disabled, error: errors[name] };
        if (name === 'fullName')
          return <Input key={name} {...props} label="Nome completo" autoComplete="name" />;
        if (name === 'email')
          return (
            <Input
              key={name}
              {...props}
              type="email"
              label="E-mail"
              autoComplete={screen === 'login' ? 'username' : 'email'}
              autoCapitalize="none"
              spellCheck={false}
            />
          );
        const label =
          name === 'confirmation'
            ? screen === 'reset'
              ? 'Confirmar nova senha'
              : 'Confirmar senha'
            : screen === 'reset'
              ? 'Nova senha'
              : 'Senha';
        return (
          <PasswordInput
            key={name}
            {...props}
            label={label}
            autoComplete={screen === 'login' ? 'current-password' : 'new-password'}
          />
        );
      })}
      {screen === 'login' && (
        <Link className="text-link justify-self-start" to="/recuperar-senha">
          Esqueci minha senha
        </Link>
      )}
      <Button type="submit" disabled={disabled} loading={preview?.loading}>
        {preview?.loading ? 'Processando…' : action}
      </Button>
      <div className="auth-links">
        {screen === 'login' ? (
          <>
            Ainda não tem conta?{' '}
            <Link className="text-link" to="/cadastro">
              Criar conta
            </Link>
          </>
        ) : (
          <Link className="text-link" to="/login">
            Voltar para entrar
          </Link>
        )}
      </div>
    </form>
  );
}
