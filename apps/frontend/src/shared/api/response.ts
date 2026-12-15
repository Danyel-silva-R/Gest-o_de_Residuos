import { ApiError } from './errors';
export async function readResponse(response: Response): Promise<unknown> {
  if (!response.ok) throw new ApiError('http', response.status);
  const text = await response.text();
  if (!text) return undefined;
  const media = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (media !== 'application/json' && !media?.endsWith('+json')) return text;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('invalid');
  }
}
