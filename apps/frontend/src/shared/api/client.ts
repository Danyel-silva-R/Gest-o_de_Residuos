import { environment } from '@/shared/config/environment';
import { ApiError } from './errors';
import { readResponse } from './response';
import type { Body, Options, Params } from './types';

export function apiUrl(path: string, query?: Params) {
  const { origin } = environment();
  if (!path.startsWith('/') || path.startsWith('//') || /[\\?#\s\p{Cc}]/u.test(path))
    throw new ApiError('configuration');
  const url = new URL(path, origin);
  if (url.origin !== origin) throw new ApiError('configuration');
  for (const [key, value] of Object.entries(query ?? {}))
    if (value != null) url.searchParams.set(key, String(value));
  return url;
}

async function request<T>(
  method: string,
  path: string,
  body: Body | undefined,
  { query, headers, signal, timeoutMs = 10000, decode }: Options<T> = {},
): Promise<T> {
  const url = apiUrl(path, query);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
    throw new ApiError('configuration');
  let init: RequestInit;
  try {
    const fields = new Headers(headers);
    let data;
    if (body instanceof FormData) {
      fields.delete('content-type');
      data = body;
    } else if (body !== undefined) {
      data = JSON.stringify(body);
      if (!fields.has('content-type')) fields.set('content-type', 'application/json');
    }
    init = {
      method,
      headers: fields,
      body: data,
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
    };
  } catch {
    throw new ApiError('configuration');
  }
  const controller = new AbortController();
  const cancel = () => controller.abort('cancelled');
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => controller.abort('timeout'), timeoutMs);
  try {
    controller.signal.throwIfAborted();
    const response = await fetch(url, { ...init, signal: controller.signal });
    const value = await readResponse(response);
    if (!decode) return value as T;
    try {
      return decode(value);
    } catch {
      throw new ApiError('invalid');
    }
  } catch (error) {
    if (controller.signal.aborted)
      throw new ApiError(controller.signal.reason === 'timeout' ? 'timeout' : 'cancelled');
    if (error instanceof ApiError) throw error;
    throw new ApiError('network');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
function write(method: 'POST' | 'PUT' | 'PATCH') {
  return <T = unknown>(path: string, body: Body, options?: Options<T>) =>
    request(method, path, body, options);
}
export const api = {
  get: <T = unknown>(path: string, options?: Options<T>) =>
    request('GET', path, undefined, options),
  post: write('POST'),
  put: write('PUT'),
  patch: write('PATCH'),
  delete: <T = unknown>(path: string, options?: Options<T> & { body?: Body }) =>
    request('DELETE', path, options?.body, options),
};
