import { AdministrativeShell, type ShellProps } from './AdministrativeShell';
import type { Institution } from './Identity';

export function MunicipalLayout(props: ShellProps & { institution?: Institution }) {
  return <AdministrativeShell {...props} area="municipal" />;
}
