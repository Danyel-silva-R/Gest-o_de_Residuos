import { z } from 'zod';

/** Municipio publicado em respostas publicas (sem coordenadas nem dado pessoal). */
export const esquemaMunicipio = z.object({
  id: z.string(),
  nome: z.string(),
  uf: z.string(),
  codigoIbge: z.string().nullable(),
});

export type MunicipioPublico = z.infer<typeof esquemaMunicipio>;

export const esquemaListaMunicipios = z.object({
  dados: z.array(esquemaMunicipio),
  meta: z.object({ page: z.number(), pageSize: z.number(), total: z.number() }),
});
