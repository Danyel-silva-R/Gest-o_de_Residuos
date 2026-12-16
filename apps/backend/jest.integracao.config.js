/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  roots: ['<rootDir>/test/integracao'],
  testMatch: ['**/*.integracao-spec.ts'],
  setupFiles: ['<rootDir>/test/apoio/ambiente.ts'],
  testTimeout: 30000,
  // Um processo por arquivo: cada teste conecta no Postgres de verdade e fecha no fim.
  maxWorkers: 1,
  forceExit: true,
};
