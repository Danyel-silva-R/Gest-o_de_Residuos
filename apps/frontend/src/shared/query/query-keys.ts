export const healthKey = (origin: string, mocked: boolean) =>
  ['public', origin, mocked ? 'simulation' : 'server', 'health'] as const;
