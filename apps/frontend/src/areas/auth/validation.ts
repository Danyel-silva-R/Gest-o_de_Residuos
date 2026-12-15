export const screens = {
  login: {
    title: 'Entrar',
    hint: 'Acesso ao portal com e-mail e senha.',
    action: 'Entrar',
    fields: ['email', 'password'],
  },
  signup: {
    title: 'Criar conta',
    hint: 'Cadastro exclusivo para cidadãos.',
    action: 'Criar conta',
    fields: ['fullName', 'email', 'password', 'confirmation'],
  },
  recovery: {
    title: 'Recuperar senha',
    hint: 'A recuperação de acesso usa o e-mail da conta.',
    action: 'Solicitar recuperação',
    fields: ['email'],
  },
  reset: {
    title: 'Redefinir senha',
    hint: 'A nova senha deve ser igual nos dois campos.',
    action: 'Confirmar nova senha',
    fields: ['password', 'confirmation'],
  },
} as const;
export type Screen = keyof typeof screens;
export type Field = (typeof screens)[Screen]['fields'][number];
export type Errors = Partial<Record<Field, string>>;
export function validate(screen: Screen, values: FormData) {
  const errors: Errors = {};
  for (const name of screens[screen].fields) {
    const value = String(values.get(name) ?? '');
    switch (name) {
      case 'fullName':
        if (!value.trim()) errors.fullName = 'Informe seu nome completo.';
        break;
      case 'email':
        if (!value.trim()) errors.email = 'Informe seu e-mail.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          errors.email = 'Use um e-mail no formato nome@exemplo.com.';
        break;
      case 'password':
        if (!value) errors.password = 'Informe a senha.';
        break;
      case 'confirmation':
        if (!value) errors.confirmation = 'Repita a senha.';
        else if (value !== values.get('password')) errors.confirmation = 'As senhas não coincidem.';
        break;
    }
  }
  return errors;
}
