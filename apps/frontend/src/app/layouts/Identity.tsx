import { Building2, Globe2, UserRound } from 'lucide-react';
import { Avatar } from '@/shared/ui/data-display/display';
import { DropdownMenu } from '@/shared/ui/navigation/navigation';

export type Institution = {
  municipality: string;
  organization?: string;
  logo?: string;
  context?: string;
};
export function OrganizationIdentity({
  institution,
  global = false,
}: {
  institution?: Institution;
  global?: boolean;
}) {
  const Icon = global ? Globe2 : Building2;
  return (
    <div className="institution">
      {institution?.logo && !global ? (
        <img alt="" src={institution.logo} />
      ) : (
        <Icon aria-hidden="true" />
      )}
      <div>
        <strong>
          {global
            ? 'Administração global'
            : (institution?.municipality ?? 'Município não definido')}
        </strong>
        <span>
          {global
            ? 'Plataforma'
            : (institution?.organization ?? institution?.context ?? 'Secretaria Municipal')}
        </span>
      </div>
    </div>
  );
}
export function UserMenu({ name, onProfile }: { name?: string; onProfile?: () => void }) {
  return (
    <div className="user-tools">
      {name ? <Avatar name={name} /> : <UserRound aria-hidden="true" />}
      <DropdownMenu
        label="Perfil"
        items={[
          onProfile
            ? { label: 'Ver perfil', onSelect: onProfile }
            : { label: 'Perfil indisponível', disabled: true, onSelect: () => undefined },
        ]}
      />
    </div>
  );
}
