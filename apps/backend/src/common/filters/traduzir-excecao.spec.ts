import { HttpException } from '@nestjs/common';
import { Erros } from '../errors/erros';
import { traduzirExcecao } from './traduzir-excecao';

const REQUEST_ID = 'c0ffee00-1111-4222-8333-444455556666';

describe('envelope de erro { code, message, requestId }', () => {
  it('traduz erro de dominio mantendo status, code, message e requestId', () => {
    const traduzido = traduzirExcecao(
      Erros.naoEncontrado('Organizacao nao encontrada.'),
      REQUEST_ID,
    );

    expect(traduzido.status).toBe(404);
    expect(traduzido.corpo).toEqual({
      code: 'NotFound',
      message: 'Organizacao nao encontrada.',
      requestId: REQUEST_ID,
    });
  });

  it('acrescenta Retry-After no 429 de login', () => {
    const traduzido = traduzirExcecao(Erros.muitasTentativas(120), REQUEST_ID);

    expect(traduzido.status).toBe(429);
    expect(traduzido.cabecalhos['Retry-After']).toBe('120');
    expect(traduzido.corpo.code).toBe('TooManyLoginAttempts');
  });

  it('inclui fieldErrors quando existe erro de campo', () => {
    const traduzido = traduzirExcecao(
      Erros.entradaInvalida([{ field: 'email', message: 'E-mail invalido.' }]),
      REQUEST_ID,
    );

    expect(traduzido.status).toBe(400);
    expect(traduzido.corpo.fieldErrors).toEqual([{ field: 'email', message: 'E-mail invalido.' }]);
  });

  it('traduz HttpException do Nest (ex.: rota inexistente)', () => {
    const traduzido = traduzirExcecao(new HttpException('Cannot GET /x', 404), REQUEST_ID);

    expect(traduzido.status).toBe(404);
    expect(traduzido.corpo.requestId).toBe(REQUEST_ID);
  });

  it('erro inesperado vira 500 generico: sem stack, sem SQL, sem nome de tabela', () => {
    const falha = new Error('relation "usuario" does not exist at SELECT * FROM usuario');
    const traduzido = traduzirExcecao(falha, REQUEST_ID);

    expect(traduzido.status).toBe(500);
    expect(traduzido.corpo).toEqual({
      code: 'InternalError',
      message: 'Erro interno. Tente novamente mais tarde.',
      requestId: REQUEST_ID,
    });
    expect(JSON.stringify(traduzido.corpo)).not.toMatch(/usuario|SELECT|at /);
  });

  it('corpo de 500 nunca carrega a stack da excecao', () => {
    const falha = new Error('falha interna');
    falha.stack = 'Error: falha interna\n    at Repository.algo (/app/src/repo.ts:1:1)';

    expect(JSON.stringify(traduzirExcecao(falha, REQUEST_ID).corpo)).not.toContain('repo.ts');
  });
});
