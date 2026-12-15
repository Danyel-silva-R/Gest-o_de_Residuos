export function apiOrigin(value = 'http://localhost:3001') {
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.href !== url.origin + '/'
  ) {
    throw new Error('VITE_API_BASE_URL deve conter apenas a origem HTTP ou HTTPS.');
  }
  return url.origin;
}
