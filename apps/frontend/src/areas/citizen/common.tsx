import { Select } from '@/shared/ui/forms/fields';
import type { Municipality } from './models';
export {
  Pages,
  type Period,
  PeriodFields,
  Results,
  within,
} from '@/shared/ui/data-display/collection';
export function LocationFields({
  places,
  city,
  district,
  onCity,
  onDistrict,
  required = false,
  errors,
}: {
  places: Municipality[];
  city: string;
  district: string;
  onCity: (v: string) => void;
  onDistrict: (v: string) => void;
  required?: boolean;
  errors?: { municipality?: string; district?: string };
}) {
  const options = places.find((p) => p.name === city)?.neighborhoods ?? [];
  return (
    <>
      <Select
        id="municipality"
        label="Município"
        required={required}
        value={city}
        error={errors?.municipality}
        onChange={(e) => onCity(e.target.value)}
      >
        <option value="" disabled>
          Selecione
        </option>
        {places.map((p) => (
          <option key={p.name}>{p.name}</option>
        ))}
      </Select>
      <Select
        id="district"
        label="Bairro"
        required={required}
        value={district}
        disabled={!city}
        error={errors?.district}
        onChange={(e) => onDistrict(e.target.value)}
      >
        <option value="">{required ? 'Selecione' : 'Todos os bairros'}</option>
        {options.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </Select>
    </>
  );
}
export function Facts({ fields }: { fields: Record<string, string | undefined> }) {
  return (
    <dl className="cp-facts">
      {Object.entries(fields)
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
