import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type EventoDeAuditoria =
  | 'CADASTRO'
  | 'LOGIN'
  | 'LOGIN_RECUSADO'
  | 'LOGIN_BLOQUEADO'
  | 'LOGOUT'
  | 'RECUPERACAO_SOLICITADA'
  | 'RECUPERACAO_CONFIRMADA'
  | 'SENHA_ALTERADA'
  | 'MEMBRO_CONVIDADO'
  | 'MEMBRO_ACEITO';

export interface RegistroDeAuditoria {
  evento: EventoDeAuditoria;
  /** `usuario` e global (P-06): o tenant do vinculo nunca e o do e-mail. */
  usuarioId: string | null;
  /** Tenant do vinculo quando o evento acontece dentro dele (nunca do corpo). */
  tenantId: string | null;
  ip?: string;
  userAgent?: string;
  /** Dados ja mascarados; nunca senha, token ou hash. */
  detalhe?: Record<string, unknown>;
}

/** Contrato da auditoria (troca de destino sem tocar nos modulos). */
export abstract class Auditoria {
  abstract registrar(registro: RegistroDeAuditoria): Promise<void>;
}

/**
 * Auditoria na tabela `auditoria` (colunas `acao`/`entidade`/`dados`).
 *
 * Escrita sempre dentro do `withTenant` do caso de uso para a RLS de escrita
 * valer; por isso a falha de auditoria nunca engole a do negocio, mas tambem
 * nunca derruba a resposta: o erro vai para o log mascarado.
 */
@Injectable()
export class AuditoriaPrisma implements Auditoria {
  private readonly logger = new Logger(AuditoriaPrisma.name);

  constructor(private readonly prisma: PrismaService) {}

  async registrar(registro: RegistroDeAuditoria): Promise<void> {
    try {
      await this.prisma.auditoria.create({
        data: {
          usuarioId: registro.usuarioId,
          acao: registro.evento,
          entidade: 'usuario',
          dados: (registro.detalhe ?? null) as never,
          ip: registro.ip ?? null,
          userAgent: registro.userAgent ?? null,
        },
        select: { id: true },
      });
    } catch (erro) {
      this.logger.warn(
        `falha ao auditar ${registro.evento}: ${erro instanceof Error ? erro.name : 'erro'}`,
      );
    }
  }
}
