// @vitest-environment node
import { HttpResponse, http } from 'msw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { healthHandler } from '@/mocks/handlers/health';
import { healthy } from '@/mocks/fixtures/health';
import { api, apiUrl } from '@/shared/api/client';
import { ApiError } from '@/shared/api/errors';
import { getHealth, parseHealth } from '@/shared/api/health';
import { apiOrigin, environment } from '@/shared/config/environment';
import { createQueryClient } from '@/shared/query/query-client';
import { healthKey } from '@/shared/query/query-keys';
import { retryQuery } from '@/shared/query/query-policy';

const root = 'http://localhost:3001';
const echo = root + '/synthetic';
const unhandled: string[] = [];
beforeAll(() => {
  server.listen({
    onUnhandledRequest(request, print) {
      unhandled.push(request.method + ' ' + request.url);
      print.error();
    },
  });
});
afterEach(() => {
  server.resetHandlers();
  expect(unhandled.splice(0)).toEqual([]);
});
afterAll(() => server.close());

it('isola a origem e serializa parâmetros', () => {
  expect(apiUrl('/health', { q: 'a & b', p: 0, on: false, skip: null }).href).toBe(
    root + '/health?q=a+%26+b&p=0&on=false',
  );
  for (const path of [
    '//evil.test',
    'https://evil.test',
    '/\\evil.test',
    '/a?x',
    '/a#b',
    '/\t/evil.test',
  ])
    expect(() => apiUrl(path)).toThrow(ApiError);
  for (const value of [
    'https://a/..',
    'https://@host',
    'https://h?',
    'http:host',
    'file:///a',
    'https://host\\x',
  ])
    expect(() => apiOrigin(value)).toThrow(ApiError);
});
it('exige ativação explícita e bloqueia a produção', () => {
  vi.stubEnv('VITE_ENABLE_MOCKS', 'false');
  expect(environment().mocked).toBe(false);
  vi.stubEnv('VITE_ENABLE_MOCKS', 'true');
  expect(environment().mocked).toBe(true);
  expect(environment({ ...import.meta.env, DEV: false, PROD: true }).mocked).toBe(false);
  vi.stubEnv('VITE_ENABLE_MOCKS', '1');
  expect(() => environment()).toThrow(ApiError);
});
it('consome o handler confirmado e descarta campos adicionais', async () => {
  expect(await getHealth()).toEqual(healthy);
  expect(parseHealth({ ...healthy, extra: 1 })).toEqual(healthy);
  for (const uptime of [-1, 1.5, Infinity, '4', null])
    expect(() => parseHealth({ status: 'ok', uptime })).toThrow(ApiError);
  expect(() => parseHealth({ status: 'down', uptime: 1 })).toThrow(ApiError);
});
it('serializa apenas o corpo JSON e respeita cabeçalhos', async () => {
  server.use(
    http.all(echo, async ({ request }) =>
      HttpResponse.json({
        method: request.method,
        type: request.headers.get('content-type'),
        body: await request.text(),
        custom: request.headers.get('x-test'),
        credentials: request.credentials,
        redirect: request.redirect,
      }),
    ),
  );
  expect(await api.get('/synthetic')).toMatchObject({
    type: null,
    body: '',
    credentials: 'omit',
    redirect: 'error',
  });
  const opts = { headers: { 'x-test': 'ok' } };
  for (const method of ['post', 'put', 'patch', 'delete'] as const) {
    const body = { id: 2 };
    const value = await (method === 'delete'
      ? api.delete('/synthetic', { ...opts, body })
      : api[method]('/synthetic', body, opts));
    expect(value).toMatchObject({
      method: method.toUpperCase(),
      type: 'application/json',
      body: JSON.stringify(body),
      custom: 'ok',
    });
  }
  const form = new FormData();
  form.set('file', 'abc');
  expect(
    await api.post('/synthetic', form, { headers: { 'Content-Type': 'application/json' } }),
  ).toMatchObject({
    type: expect.stringContaining('multipart/form-data; boundary='),
    body: expect.stringContaining('abc'),
  });
});
it('aceita texto e respostas vazias sem contrato', async () => {
  server.use(
    http.get(echo, () => HttpResponse.text('olá')),
    http.delete(echo, () => new HttpResponse(null, { status: 204 })),
  );
  expect(await api.get('/synthetic')).toBe('olá');
  expect(await api.delete('/synthetic')).toBeUndefined();
  await expect(api.get('/synthetic', { timeoutMs: 0 })).rejects.toMatchObject({
    kind: 'configuration',
  });
});
it.each(['invalid', 'malformed', 'empty', 'network'])('distingue falha %s', async (scenario) => {
  server.use(healthHandler(scenario));
  await expect(getHealth()).rejects.toMatchObject({
    kind: scenario === 'network' ? 'network' : 'invalid',
  });
});
it.each([400, 401, 403, 404, 409, 422, 429, 500, 502, 503, 504])(
  'protege detalhes de HTTP %i e limita repetição',
  async (status) => {
    server.use(http.get(echo, () => HttpResponse.text('detalhe interno', { status })));
    const error: unknown = await api.get('/synthetic').catch((e) => e);
    expect(error).toMatchObject({ kind: 'http', status });
    expect(String(error)).not.toContain('detalhe interno');
    expect(retryQuery(0, error)).toBe(status >= 500);
    expect(retryQuery(1, error)).toBe(false);
  },
);
it('aborta a espera por tempo ou por ação explícita', async () => {
  server.use(
    http.get(echo, async ({ request }) => {
      await new Promise<void>((resolve) =>
        request.signal.addEventListener('abort', () => resolve(), { once: true }),
      );
      return HttpResponse.json({});
    }),
  );
  await expect(api.get('/synthetic', { timeoutMs: 40 })).rejects.toMatchObject({ kind: 'timeout' });
  const c = new AbortController();
  const pending = api.get('/synthetic', { signal: c.signal });
  setTimeout(() => c.abort(), 40);
  await expect(pending).rejects.toMatchObject({ kind: 'cancelled' });
  await expect(getHealth(c.signal)).rejects.toMatchObject({ kind: 'cancelled' });
});
it('separa caches e restringe retry', () => {
  const client = createQueryClient();
  expect(client.getDefaultOptions().mutations?.retry).toBe(false);
  for (const kind of ['network', 'timeout', 'configuration', 'invalid', 'cancelled'] as const)
    expect(retryQuery(0, new ApiError(kind))).toBe(['network', 'timeout'].includes(kind));
  expect(retryQuery(0, new Error())).toBe(false);
  client.setQueryData(healthKey(root, true), healthy);
  expect(client.getQueryData(healthKey(root, false))).toBeUndefined();
  expect(client.getQueryData(healthKey('https://example.org', true))).toBeUndefined();
  client.clear();
});
