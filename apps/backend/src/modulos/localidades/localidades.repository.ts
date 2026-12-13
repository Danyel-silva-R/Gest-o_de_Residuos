import type { Origem } from '../../db/data-source';
import { Municipio } from '../../db/entidades/municipio.entidade';

/**
 * Localidades = municipios (referencia global da plataforma) e bairros do tenant.
 * Bairros vivem em `organizacoes.repository.ts` porque o contrato os publica sob
 * `/organizacoes/{id}/bairros`. Aqui fica o catalogo de municipios, que a
 * ingestao dos ja cadastrados (decisao pendente) vai usar.
 */
export const localidadesRepository = {
  async listarMunicipios(origem: Origem): Promise<Municipio[]> {
    return origem
      .obter()
      .getRepository(Municipio)
      .createQueryBuilder('m')
      .orderBy('m.nome', 'ASC')
      .getMany();
  },

  async buscarMunicipio(origem: Origem, municipioId: string): Promise<Municipio | null> {
    return origem
      .obter()
      .getRepository(Municipio)
      .findOne({ where: { id: municipioId } });
  },

  async inserirMunicipio(origem: Origem, municipio: Municipio): Promise<void> {
    await origem.obter().getRepository(Municipio).insert(municipio);
  },
};
