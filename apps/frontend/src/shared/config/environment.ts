import { ApiError } from '@/shared/api/errors';
export function apiOrigin(value = 'http://localhost:3001') {
  if (!/^https?:\/\/[^\s\\/?#@]+\/?$/i.test(value) || !URL.canParse(value))
    throw new ApiError('configuration');
  return new URL(value).origin;
}
export function environment(
  env: Pick<ImportMetaEnv, 'DEV' | 'PROD' | 'VITE_API_BASE_URL' | 'VITE_ENABLE_MOCKS'> = {
    DEV: import.meta.env.DEV,
    PROD: import.meta.env.PROD,
    VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
    VITE_ENABLE_MOCKS: import.meta.env.VITE_ENABLE_MOCKS,
  },
) {
  const flag = env.VITE_ENABLE_MOCKS ?? 'false';
  if (env.DEV && flag !== 'true' && flag !== 'false') throw new ApiError('configuration');
  return {
    origin: apiOrigin(env.VITE_API_BASE_URL),
    mocked: env.DEV && !env.PROD && flag === 'true',
  };
}
