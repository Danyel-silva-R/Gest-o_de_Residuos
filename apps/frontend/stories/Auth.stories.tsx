import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthLayout as Frame } from '@/app/layouts/AuthLayout';
import { AuthForm } from '@/areas/auth/AuthForm';
import { type Screen, validate } from '@/areas/auth/validation';
import { PasswordInput as Password } from '@/shared/ui/forms/PasswordInput';
import { Alert } from '@/shared/ui/feedback/feedback';

export default { title: 'Auth', parameters: { layout: 'fullscreen' } };
const states = {
  network: ['Falha de conexão', 'Verifique a conexão e tente novamente.'],
  unexpected: ['Erro inesperado', 'Tente novamente em alguns instantes.'],
  rejected: ['Não foi possível entrar', 'Confira os dados informados.'],
  invalid: ['Link inválido', 'Solicite outro link de recuperação.'],
  expired: ['Link expirado', 'Solicite outro link de recuperação.'],
  received: [
    'Solicitação recebida',
    'Se houver uma conta com o e-mail informado, você receberá orientações.',
  ],
  done: ['Senha redefinida', 'Você já pode voltar à tela de entrada.'],
} as const;
type State = keyof typeof states | 'loading' | 'errors' | 'initial' | 'offline';
const paths = {
  '/login': 'login',
  '/cadastro': 'signup',
  '/recuperar-senha': 'recovery',
  '/redefinir-senha': 'reset',
} as const;
function example(initial: Screen, state: State = 'initial') {
  return function Example() {
    const start =
      Object.keys(paths).find((path) => paths[path as keyof typeof paths] === initial) ?? '/login';
    return (
      <MemoryRouter initialEntries={[start]}>
        <p className="bg-secondary p-2 text-center font-semibold">
          Demonstração · Use apenas dados fictícios. Nada será enviado.
        </p>
        <Routes>
          <Route element={<Frame />}>
            {Object.entries(paths).map(([path, screen]) => {
              const mode = screen === initial ? state : 'initial';
              const message = mode in states ? states[mode as keyof typeof states] : undefined;
              const status = message ? (
                <Alert
                  variant={mode === 'received' || mode === 'done' ? 'success' : 'error'}
                  title={message[0]}
                  description={message[1]}
                />
              ) : undefined;
              return (
                <Route
                  key={path}
                  path={path}
                  element={
                    <AuthForm
                      key={screen}
                      screen={screen}
                      preview={
                        mode === 'offline'
                          ? undefined
                          : {
                              message: status,
                              loading: mode === 'loading',
                              errors:
                                mode === 'errors' ? validate(screen, new FormData()) : undefined,
                            }
                      }
                    />
                  }
                />
              );
            })}
            <Route path="/" element={<p>Fim da demonstração do acesso.</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  };
}
export const AuthLayout = example('login', 'offline');
export const Login = example('login');
export const Cadastro = example('signup');
export const Recuperacao = example('recovery');
export const Redefinicao = example('reset');
export const Validacao = example('signup', 'errors');
export const Indisponivel = example('reset', 'offline');
export const Processamento = example('recovery', 'loading');
export const Redefinindo = example('reset', 'loading');
export const Conexao = example('recovery', 'network');
export const Falha = example('reset', 'unexpected');
export const ErroDeFormulario = example('login', 'rejected');
export const LinkInvalido = example('reset', 'invalid');
export const LinkExpirado = example('reset', 'expired');
export const Recebida = example('recovery', 'received');
export const Concluida = example('reset', 'done');
export function PasswordInput() {
  return (
    <main className="mx-auto max-w-md p-6">
      <p>Demonstração · Use somente texto fictício.</p>
      <Password label="Senha" autoComplete="new-password" />
    </main>
  );
}
