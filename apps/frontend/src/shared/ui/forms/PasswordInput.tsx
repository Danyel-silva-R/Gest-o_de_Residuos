import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import { IconButton } from '../primitives/button';
import { Input } from './fields';

type Props = Omit<ComponentProps<typeof Input>, 'type' | 'autoComplete' | 'endAction'> & {
  autoComplete: 'current-password' | 'new-password';
};
export function PasswordInput({ label, disabled, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const shown = visible && !disabled;
  const Icon = shown ? EyeOff : Eye;
  return (
    <Input
      {...props}
      label={label}
      disabled={disabled}
      type={shown ? 'text' : 'password'}
      endAction={
        <IconButton
          variant="ghost"
          disabled={disabled}
          label={(shown ? 'Ocultar' : 'Mostrar') + ' senha do campo ' + label}
          onClick={() => setVisible(!shown)}
        >
          <Icon size={20} />
        </IconButton>
      }
    />
  );
}
