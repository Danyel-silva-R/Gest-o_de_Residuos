import type { VinculoAtivo } from './scope.rules';
import { decidirEscopo, organizationIdDaUrl, ROTA_PADRAO } from './scope.rules';

const ORG_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ORG_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const USUARIO = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const vinculoA: VinculoAtivo = { tenantId: ORG_A, papel: 'RECEPIONISTA', ativa: true };

describe('regras de escopo por requisicao (isolamento por tenant)', () => {
  it('rota publica usa escopo public, sem tenant e sem usuario', () => {
    const { veredito, ctx } = decidirEscopo(
      { ...ROTA_PADRAO, publica: true },
      { usuarioId: USUARIO },
      vinculoA,
      ORG_A,
    );

    expect(veredito.permitido).toBe(true);
    expect(ctx).toEqual({ tenantId: null, userId: null, scope: 'public', papel: null });
  });

  it('sem sessao responde 401', () => {
    const { veredito, ctx } = decidirEscopo(ROTA_PADRAO, null, null, null);

    expect(veredito).toEqual({ permitido: false, status: 401, motivo: 'SEM_SESSAO' });
    expect(ctx).toBeNull();
  });

  it('sessao sem vinculo ativo nao ganha tenant (sem tenant padrao)', () => {
    const { veredito, ctx } = decidirEscopo(ROTA_PADRAO, { usuarioId: USUARIO }, null, null);

    expect(veredito).toEqual({ permitido: false, status: 403, motivo: 'SEM_VINCULO' });
    expect(ctx).toBeNull();
  });

  it('vinculo municipal ativo em rota com papel vira staff', () => {
    const { veredito, ctx } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['ADMINISTRADOR_MUNICIPAL'] },
      { usuarioId: USUARIO },
      { tenantId: ORG_A, papel: 'ADMINISTRADOR_MUNICIPAL', ativa: true },
      null,
    );

    expect(veredito.permitido).toBe(true);
    expect(ctx).toEqual({
      tenantId: ORG_A,
      userId: USUARIO,
      scope: 'staff',
      papel: 'ADMINISTRADOR_MUNICIPAL',
    });
  });

  it('organizationId da URL de outra organizacao responde 404, nunca 403 nem 200', () => {
    const { veredito, ctx } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['RECEPIONISTA'] },
      { usuarioId: USUARIO },
      vinculoA,
      ORG_B,
    );

    expect(veredito).toEqual({ permitido: false, status: 404, motivo: 'ORG_URL' });
    expect(ctx).toBeNull();
  });

  it('organizationId da URL igual ao vinculo continua valendo o tenant do vinculo', () => {
    const { veredito, ctx } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['RECEPIONISTA'] },
      { usuarioId: USUARIO },
      vinculoA,
      ORG_A,
    );

    expect(veredito.permitido).toBe(true);
    expect(ctx?.tenantId).toBe(ORG_A);
  });

  it('organizacao inativa corta tudo com 403', () => {
    const { veredito } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['ADMINISTRADOR_MUNICIPAL'] },
      { usuarioId: USUARIO },
      { tenantId: ORG_A, papel: 'ADMINISTRADOR_MUNICIPAL', ativa: false },
      null,
    );

    expect(veredito).toEqual({ permitido: false, status: 403, motivo: 'ORGANIZACAO_INATIVA' });
  });

  it('papel fora da lista e recusado (fail-closed ate a matriz P-01)', () => {
    const { veredito } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['ADMINISTRADOR_MUNICIPAL'] },
      { usuarioId: USUARIO },
      { tenantId: ORG_A, papel: 'OPERADOR', ativa: true },
      null,
    );

    expect(veredito).toEqual({ permitido: false, status: 403, motivo: 'PAPEL' });
  });

  it('rota do cidadao: cidadao puro passa sem tenant; servidor usa o proprio usuario', () => {
    const cidadao = decidirEscopo(
      { ...ROTA_PADRAO, escopoSemTenant: true },
      { usuarioId: USUARIO },
      null,
      null,
    );
    expect(cidadao.veredito.permitido).toBe(true);
    expect(cidadao.ctx).toEqual({ tenantId: null, userId: USUARIO, scope: 'citizen', papel: null });

    const servidor = decidirEscopo(
      { ...ROTA_PADRAO, escopoSemTenant: true },
      { usuarioId: USUARIO },
      vinculoA,
      null,
    );
    expect(servidor.veredito.permitido).toBe(true);
    // Mesmo servidor, a rota do cidadao nunca aplica o tenant municipal.
    expect(servidor.ctx?.tenantId).toBeNull();
  });

  it('rota com papel nao aceita cidadao sem vinculo', () => {
    const { veredito } = decidirEscopo(
      { ...ROTA_PADRAO, roles: ['RECEPIONISTA'] },
      { usuarioId: USUARIO },
      null,
      null,
    );

    expect(veredito.status).toBe(403);
  });

  it('extrai o organizationId do caminho da requisicao', () => {
    expect(organizationIdDaUrl(`/api/v1/organizations/${ORG_A}/members`)).toBe(ORG_A);
    expect(organizationIdDaUrl(`/api/v1/organizations/${ORG_A}`)).toBe(ORG_A);
    expect(organizationIdDaUrl('/api/v1/organizations/public')).toBeNull();
    expect(organizationIdDaUrl(undefined)).toBeNull();
  });
});
