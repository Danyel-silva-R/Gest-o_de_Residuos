import { useLocation, useNavigate } from 'react-router';
import { PageHeader } from '@/app/layouts/PageFrame';
import { EquipmentDetails } from '@/areas/secretaria/equipment/Details';
import { EquipmentForm } from '@/areas/secretaria/equipment/Form';
import { EquipmentListing } from '@/areas/secretaria/equipment/Listing';
import type { Area, EquipmentData, Visit } from '@/areas/secretaria/equipment/models';
export function EquipmentPages({
  area,
  data,
  municipality,
  root,
}: {
  area: Area;
  data: EquipmentData;
  municipality: string;
  root: string;
}) {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const visit: Visit = (path, equipment) => navigate(root + '/' + path, { state: { equipment } });
  const props = { area, data, municipality, visit };
  const [, id, section] = pathname.slice(root.length + 1).split('/');
  const { rows, create } = data[area];
  const row = Array.isArray(rows) ? rows.find((item) => item.id === id) : undefined;
  if (!id || id === 'restricoes')
    return <EquipmentListing {...props} restricted={id === 'restricoes'} />;
  if (id === 'novo' && create) return <EquipmentForm {...props} equipment={state?.equipment} />;
  if (row) {
    if (section === 'editar' && 'code' in row && row.actions?.includes('edit'))
      return <EquipmentForm {...props} item={row} />;
    if (!section || section === 'historico')
      return (
        <EquipmentDetails
          {...props}
          row={row}
          history={section === 'historico'}
          simulate={data.simulate}
        />
      );
  }
  return <PageHeader title="Exemplo indisponível" />;
}
