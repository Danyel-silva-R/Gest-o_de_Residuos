import type { Origem } from '../../db/data-source';
import { localidadesRepository } from './localidades.repository';
import type { MunicipioPublico } from './localidades.schemas';

/**
 * Localidades usadas pelos filtros (bairro) e pelo cadastro de solicitacao
 * (municipio). Leitura publica: municipio nao e dado pessoal.
 */
export const localidadesService = {
  async listarMunicipios(
    contexto: { origem: Origem },
    filtros: { page: number; pageSize: number },
  ): Promise<{
    dados: MunicipioPublico[];
    meta: { page: number; pageSize: number; total: number };
  }> {
    const municipios = await localidadesRepository.listarMunicipios(contexto.origem);
    const inicio = (filtros.page - 1) * filtros.pageSize;
    return {
      dados: municipios.slice(inicio, inicio + filtros.pageSize).map((m) => ({
        id: m.id,
        nome: m.nome,
        uf: m.uf,
        codigoIbge: m.codigoIbge,
      })),
      meta: { page: filtros.page, pageSize: filtros.pageSize, total: municipios.length },
    };
  },
};
