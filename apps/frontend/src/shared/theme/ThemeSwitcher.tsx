import { Monitor, Moon, Sun } from 'lucide-react';
import { useId } from 'react';
import { useTheme } from './ThemeProvider';

const themes = [
  ['light', 'Claro', Sun],
  ['dark', 'Escuro', Moon],
  ['system', 'Sistema', Monitor],
] as const;

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const name = useId();
  return (
    <fieldset className="theme-options">
      <legend className="sr-only">Tema</legend>
      {themes.map(([value, label, Icon]) => (
        <label key={value} title={label}>
          <input
            className="sr-only"
            type="radio"
            name={name}
            value={value}
            checked={theme === value}
            onChange={() => setTheme(value)}
          />
          <Icon aria-hidden="true" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
