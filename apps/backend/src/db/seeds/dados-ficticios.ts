import type { Ambiente } from '../../config/env';
import type { Origem } from '../data-source';
import { Bairro } from '../entidades/bairro.entidade';
import { ConfiguracaoOrganizacao } from '../entidades/configuracao-organizacao.entidade';
import { MembroOrganizacao } from '../entidades/membro-organizacao.entidade';
import { Organizacao } from '../entidades/organizacao.entidade';
import { Usuario } from '../entidades/usuario.entidade';
import { gerarId, slugificar } from '../../core/sessao/aleatorio';
import { gerarHashSenha } from '../../core/sessao/senha';

/**
 * Dados ficticios para teste de integracao: NUNCA dados reais.
 * A senha e gerada aqui e devolvida em claro para o teste; ela nao existe em
 * codigo de producao e o banco guarda so o hash Argon2id.
 */

export interface CenarioOrganizacao {
  organizacaoId: string;
  publico: { usuarioId: string; email: string; senha: string };
  admin: { usuarioId: string; email: string; senha: string; membroId: string };
  operador: { usuarioId: string; email: string; senha: string; membroId: string };
  bairros: { id: string; nome: string; slug: string }[];
}

async function criarUsuario(
  origem: Origem,
  ambiente: Ambiente,
  nome: string,
): Promise<{ usuarioId: string; email: string; senha: string }> {
  const sufixo = gerarId();
  const email = `teste-${sufixo}@exemplo.test`;
  const senha = `Senha-${sufixo}`;
  const id = gerarId();
  await origem
    .obter()
    .getRepository(Usuario)
    .insert({
      id,
      nome,
      email,
      senhaHash: await gerarHashSenha(senha, ambiente.argon2),
      telefone: null,
      cpf: null,
      situacao: 'ativo',
      versaoSessao: 0,
      ultimoAcessoEm: null,
    });
  return { usuarioId: id, email, senha };
}

/** Cria uma organizacao ativa com administrador, operador e dois bairros. */
export async function semearOrganizacao(
  origem: Origem,
  ambiente: Ambiente,
  nome: string,
  { ativa = true }: { ativa?: boolean } = {},
): Promise<CenarioOrganizacao> {
  const organizacaoId = gerarId();
  await origem
    .obter()
    .getRepository(Organizacao)
    .insert({
      id: organizacaoId,
      nome,
      slug: `${slugificar(nome)}-${organizacaoId.slice(0, 8)}`,
      descricao: 'Organizacao ficticia criada pelo teste de integracao.',
      municipios: ['Breu Branco'],
      fusoHorario: 'America/Sao_Paulo',
      ativa,
      servicoPublico: true,
    });
  await origem.obter().getRepository(ConfiguracaoOrganizacao).insert({
    organizacaoId,
    telefone: null,
    email: null,
    horarioAtendimento: 'Segunda a sexta, 8h as 14h',
    prazoDias: '2',
    prorrogacaoDias: '1',
  });

  const admin = await criarUsuario(origem, ambiente, 'Administrador Ficticio');
  const operador = await criarUsuario(origem, ambiente, 'Operador Ficticio');
  const publico = await criarUsuario(origem, ambiente, 'Cidadao Ficticio');

  const membroAdmin = gerarId();
  const membroOperador = gerarId();
  await origem
    .obter()
    .getRepository(MembroOrganizacao)
    .insert([
      {
        organizacaoId,
        id: membroAdmin,
        usuarioId: admin.usuarioId,
        papel: 'administrador',
        ativo: true,
        versaoVinculo: 1,
      },
      {
        organizacaoId,
        id: membroOperador,
        usuarioId: operador.usuarioId,
        papel: 'operador',
        ativo: true,
        versaoVinculo: 1,
      },
    ]);

  const bairros = [
    { id: gerarId(), nome: 'Centro', slug: 'centro' },
    { id: gerarId(), nome: 'Jardim America', slug: 'jardim-america' },
  ];
  await origem
    .obter()
    .getRepository(Bairro)
    .insert(bairros.map((b) => ({ organizacaoId, ...b, ativo: true })));

  return {
    organizacaoId,
    publico,
    admin: { ...admin, membroId: membroAdmin },
    operador: { ...operador, membroId: membroOperador },
    bairros,
  };
}
