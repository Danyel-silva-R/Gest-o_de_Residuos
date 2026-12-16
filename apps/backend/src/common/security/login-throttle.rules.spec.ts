import {
  avaliarBloqueioLogin,
  falhasAindaRelevantes,
  falhasNaJanela,
} from './login-throttle.rules';

const JANELA_MS = 5 * 60 * 1000; // 5 minutos
const AGORA = 1_700_000_000_000;

describe('regra de bloqueio de login', () => {
  it('libera enquanto as falhas na janela forem menores que o limite', () => {
    const quatroFalhas = [AGORA - 4000, AGORA - 3000, AGORA - 2000, AGORA - 1000];

    expect(avaliarBloqueioLogin(quatroFalhas, AGORA, 5, JANELA_MS)).toEqual({
      bloqueado: false,
      retryAfterSegundos: 0,
    });
  });

  it('barra a sexta tentativa com limite de 5 falhas na janela', () => {
    const cincoFalhas = [AGORA - 5000, AGORA - 4000, AGORA - 3000, AGORA - 2000, AGORA - 1000];

    const resultado = avaliarBloqueioLogin(cincoFalhas, AGORA, 5, JANELA_MS);

    expect(resultado.bloqueado).toBe(true);
    // A falha mais antiga (AGORA - 5000) libera a janela 5 min depois dela:
    // faltam 295 s para ela sair da janela.
    expect(resultado.retryAfterSegundos).toBe(295);
  });

  it('ignora falhas que já saíram da janela', () => {
    const falhas = [
      AGORA - JANELA_MS - 1, // fora
      AGORA - JANELA_MS + 1000, // dentro (borda)
      AGORA - 1000,
    ];

    expect(falhasNaJanela(falhas, AGORA, JANELA_MS)).toEqual([
      AGORA - JANELA_MS + 1000,
      AGORA - 1000,
    ]);
  });

  it('conta as falhas que estão exatamente na borda da janela', () => {
    const falhas = [AGORA - JANELA_MS, AGORA - JANELA_MS + 1, AGORA - 1];

    expect(falhasNaJanela(falhas, AGORA, JANELA_MS)).toHaveLength(3);
  });

  it('não barra quando a janela já deslizou o bastante', () => {
    // 5 falhas antigas, mas a mais antiga já expirou: só 4 continuam na janela.
    const agora = AGORA + JANELA_MS + 2000;
    const falhas = [AGORA, AGORA + 1000, AGORA + 2000, AGORA + 3000, AGORA + 4000];

    expect(avaliarBloqueioLogin(falhas, agora, 5, JANELA_MS).bloqueado).toBe(false);
  });

  it('devolve Retry-After de pelo menos 1 segundo', () => {
    const falhas = [AGORA - JANELA_MS + 100, AGORA - 10, AGORA - 9, AGORA - 8, AGORA - 7];

    // Faltam 100 ms para a falha mais antiga sair: arredonda para cima, nunca 0.
    expect(avaliarBloqueioLogin(falhas, AGORA, 5, JANELA_MS).retryAfterSegundos).toBe(1);
  });

  it('limite 0 (ou negativo) nunca bloqueia: sem limite não há trava', () => {
    expect(avaliarBloqueioLogin([], AGORA, 0, JANELA_MS).bloqueado).toBe(false);
    expect(avaliarBloqueioLogin([AGORA - 1], AGORA, 0, JANELA_MS).bloqueado).toBe(false);
    // Sem falhas não há o que bloquear; com limite 1 e 1 falha, bloqueia.
    expect(avaliarBloqueioLogin([AGORA - 1], AGORA, 1, JANELA_MS)).toEqual({
      bloqueado: true,
      retryAfterSegundos: 300,
    });
  });

  it('mantém somente as falhas relevantes para a janela', () => {
    const falhas = [AGORA - JANELA_MS - 5000, AGORA - 2000, AGORA - 1000];

    expect(falhasAindaRelevantes(falhas, AGORA, JANELA_MS)).toEqual([AGORA - 2000, AGORA - 1000]);
  });
});
