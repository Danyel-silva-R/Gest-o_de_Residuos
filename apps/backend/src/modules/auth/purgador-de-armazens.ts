import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import {
  ARMAZEM_DE_RECUPERACAO,
  ARMAZEM_DE_SESSAO,
  ARMAZEM_DE_TENTATIVAS,
  INTERVALO_DE_PURGA_MS,
} from './estado';

/** Um armazem em memoria (ou o adapter equivalente) que sabe descartar vencidos. */
export interface ArmazemPurgavel {
  purgar(): number;
}

export const PURGADOR_DE_ARMAZENS = 'PURGADOR_DE_ARMAZENS';

/**
 * Purga periodica dos armazens em memoria (C5).
 *
 * Sem isso, uma sessao expirada — ou uma chave de tentativa de login que nunca
 * mais sera lida — fica no `Map` ate o processo reiniciar. O timer e `unref()`:
 * nunca segura o processo vivo (nem o Jest ao fim de um teste).
 */
@Injectable()
export class PurgadorDeArmazens implements OnModuleDestroy {
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(
    @Inject(ARMAZEM_DE_SESSAO) private readonly sessao: ArmazemPurgavel,
    @Inject(ARMAZEM_DE_TENTATIVAS) private readonly tentativas: ArmazemPurgavel,
    @Inject(ARMAZEM_DE_RECUPERACAO) private readonly recuperacao: ArmazemPurgavel,
  ) {
    this.timer = setInterval(() => this.purgar(), INTERVALO_DE_PURGA_MS);
    this.timer.unref();
  }

  /** Uma volta de purga; devolve os removidos (os testes chamam direto). */
  purgar(): number {
    return [this.sessao.purgar(), this.tentativas.purgar(), this.recuperacao.purgar()].reduce(
      (total, removidos) => total + removidos,
      0,
    );
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }
}
