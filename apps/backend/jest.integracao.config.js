/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  roots: ['<rootDir>/test/integracao'],
  testMatch: ['**/*.integracao-spec.ts'],
  testTimeout: 30000,
  // Um processo por arquivo: cada um conecta no Postgres de verdade e fecha
  // no fim. Sem isso o banco fica preso numa segunda instancia do modulo.
  maxWorkers: 1,
  forceExit: true,
};
