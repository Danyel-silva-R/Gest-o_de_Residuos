import { SetMetadata } from '@nestjs/common';
import type { PapelDeOrganizacao, RegrasRota } from './scope.rules';

export const METADADO_ROTA = 'rota';

/** Rota sem sessao: leitura publica (withPublicScope). */
export const RotaPublica = (): MethodDecorator & ClassDecorator =>
  SetMetadata(METADADO_ROTA, {
    publica: true,
    escopoSemTenant: true,
    roles: [],
  } satisfies RegrasRota);

/** Rota do cidadao autenticado (sempre sobre o proprio usuario, sem tenant municipal). */
export const EscopoDoCidadao = (): MethodDecorator & ClassDecorator =>
  SetMetadata(METADADO_ROTA, {
    publica: false,
    escopoSemTenant: true,
    roles: [],
  } satisfies RegrasRota);

/**
 * Rota municipal: exige vinculo ATIVO e organizacao ATIVA no tenant do vinculo.
 * A lista de papeis e a allowlist fail-closed (P-01 em aberto: na duvida, nega).
 */
export const Papeis = (...roles: PapelDeOrganizacao[]): MethodDecorator & ClassDecorator =>
  SetMetadata(METADADO_ROTA, {
    publica: false,
    escopoSemTenant: false,
    roles,
  } satisfies RegrasRota);
