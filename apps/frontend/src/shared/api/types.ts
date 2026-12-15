export type Params = Record<string, string | number | boolean | null | undefined>;
export type Options<T> = {
  query?: Params;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  decode?: (value: unknown) => T;
};
export type Body =
  FormData | Record<string, unknown> | readonly unknown[] | string | number | boolean | null;
