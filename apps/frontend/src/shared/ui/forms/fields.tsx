import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/shared/lib/utils';

type Field = { label: string; description?: string; error?: string };
type Shared = Field & Pick<ComponentProps<'input'>, 'required' | 'id' | 'aria-describedby'>;
export function Label({ className, ...props }: ComponentProps<'label'>) {
  return <label className={cn('text-body font-medium', className)} {...props} />;
}
function useField({ label, description, error, id, required, 'aria-describedby': extra }: Shared) {
  const generated = useId();
  const key = id ?? generated;
  const described =
    [extra, description && key + '-hint', error && key + '-error'].filter(Boolean).join(' ') ||
    undefined;
  return {
    title: (
      <>
        {label}
        {required ? ' (obrigatório)' : ''}
      </>
    ),
    props: {
      id: key,
      required,
      'aria-describedby': described,
      'aria-invalid': error ? true : undefined,
    },
    notes: (
      <>
        {description && (
          <p className="text-body text-muted-foreground" id={key + '-hint'}>
            {description}
          </p>
        )}
        {error && (
          <p className="text-body font-medium text-danger-ink" id={key + '-error'}>
            Erro: {error}
          </p>
        )}
      </>
    ),
  };
}
const fieldClass =
  'block min-h-11 w-full min-w-0 rounded-lg border border-input bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted-foreground aria-invalid:border-2 aria-invalid:border-danger-ink disabled:cursor-not-allowed disabled:border-dashed disabled:bg-secondary disabled:text-disabled';
function FieldFrame({
  field,
  children,
}: {
  field: ReturnType<typeof useField>;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <Label htmlFor={field.props.id}>{field.title}</Label>
      {children}
      {field.notes}
    </div>
  );
}
export function Input({
  endAction,
  label,
  description,
  error,
  className,
  ...props
}: Field & ComponentProps<'input'> & { endAction?: ReactNode }) {
  const field = useField({ ...props, label, description, error });
  const input = (
    <input
      {...props}
      {...field.props}
      className={cn(fieldClass, endAction && 'pr-14', className)}
    />
  );
  return (
    <FieldFrame field={field}>
      {endAction ? (
        <div className="relative min-w-0">
          {input}
          <div className="absolute inset-y-0 right-0 flex items-center">{endAction}</div>
        </div>
      ) : (
        input
      )}
    </FieldFrame>
  );
}
export function Textarea({
  label,
  description,
  error,
  className,
  ...props
}: Field & ComponentProps<'textarea'>) {
  const field = useField({ ...props, label, description, error });
  return (
    <FieldFrame field={field}>
      <textarea {...props} {...field.props} className={cn(fieldClass, className)} />
    </FieldFrame>
  );
}
export function Select({
  label,
  description,
  error,
  className,
  ...props
}: Field & ComponentProps<'select'>) {
  const field = useField({ ...props, label, description, error });
  return (
    <FieldFrame field={field}>
      <select {...props} {...field.props} className={cn(fieldClass, className)} />
    </FieldFrame>
  );
}
type Choice = Field & Omit<ComponentProps<'input'>, 'type' | 'role'>;
function Toggle({
  label,
  description,
  error,
  className,
  asSwitch,
  ...props
}: Choice & { asSwitch?: boolean }) {
  const field = useField({ ...props, label, description, error });
  return (
    <div>
      <Label htmlFor={field.props.id} className="flex min-h-11 items-center gap-3">
        <input
          {...props}
          {...field.props}
          type="checkbox"
          role={asSwitch ? 'switch' : undefined}
          className={cn(
            'shrink-0 disabled:cursor-not-allowed aria-invalid:outline-2 aria-invalid:outline-danger-ink',
            asSwitch ? 'ui-switch' : 'size-5',
            className,
          )}
        />
        {field.title}
      </Label>
      {field.notes}
    </div>
  );
}
export function Checkbox(props: Choice) {
  return <Toggle {...props} />;
}
export function Switch(props: Choice) {
  return <Toggle {...props} asSwitch />;
}
export function RadioGroup({
  label,
  description,
  error,
  options,
  name,
  value,
  defaultValue,
  required,
  disabled,
  onChange,
  id,
  ...props
}: Field & { options: { label: string; value: string; disabled?: boolean }[]; name: string } & Pick<
    ComponentProps<'input'>,
    'id' | 'value' | 'defaultValue' | 'onChange' | 'disabled' | 'required' | 'aria-describedby'
  >) {
  const field = useField({ ...props, label, description, error, required, id });
  return (
    <fieldset
      disabled={disabled}
      id={field.props.id}
      aria-describedby={field.props['aria-describedby']}
      aria-invalid={field.props['aria-invalid']}
    >
      <legend className="font-medium">{field.title}</legend>
      {options.map((option) => (
        <Label key={option.value} className="flex min-h-11 items-center gap-3">
          <input
            className="size-5 shrink-0"
            name={name}
            type="radio"
            required={required}
            disabled={option.disabled}
            value={option.value}
            checked={value === undefined ? undefined : value === option.value}
            defaultChecked={
              value === undefined && defaultValue !== undefined
                ? defaultValue === option.value
                : undefined
            }
            onChange={onChange}
          />
          {option.label}
        </Label>
      ))}
      {field.notes}
    </fieldset>
  );
}
