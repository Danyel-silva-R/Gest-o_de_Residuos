import { ChevronDown, ChevronRight } from 'lucide-react';
import { DropdownMenu as Menu, Tabs as RootTabs } from 'radix-ui';
import type { ReactNode } from 'react';
import { Button } from '../primitives/button';

export function Tabs({
  label,
  items,
  defaultValue,
}: {
  label: string;
  items: { value: string; label: string; content: ReactNode; disabled?: boolean }[];
  defaultValue?: string;
}) {
  return (
    <RootTabs.Root defaultValue={defaultValue ?? items.find((i) => !i.disabled)?.value}>
      <RootTabs.List
        aria-label={label}
        className="flex flex-wrap gap-2 border-b border-border pb-2"
      >
        {items.map(({ label, value, disabled }) => (
          <RootTabs.Trigger
            className="min-h-11 rounded-lg px-3 hover:underline data-[state=active]:bg-accent data-[state=active]:font-semibold data-[state=active]:text-accent-foreground data-[state=active]:underline"
            key={value}
            value={value}
            disabled={disabled}
          >
            {label}
          </RootTabs.Trigger>
        ))}
      </RootTabs.List>
      {items.map((i) => (
        <RootTabs.Content className="mt-4" key={i.value} value={i.value}>
          {i.content}
        </RootTabs.Content>
      ))}
    </RootTabs.Root>
  );
}
export function DropdownMenu({
  label,
  items,
}: {
  label: string;
  items: { label: string; onSelect: () => void; disabled?: boolean }[];
}) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button variant="outline">
          {label}
          <ChevronDown aria-hidden="true" />
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          aria-label={label}
          sideOffset={8}
          collisionPadding={12}
          className="ui-popup grid max-h-[var(--radix-dropdown-menu-content-available-height)] gap-2 overflow-y-auto p-2"
        >
          {items.map((i) => (
            <Menu.Item
              className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 data-[disabled]:text-disabled data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[highlighted]:underline"
              key={i.label}
              disabled={i.disabled}
              onSelect={i.onSelect}
            >
              {i.label}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Caminho de navegação">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map(({ label, href }, i) => (
          <li key={i} className="flex min-h-11 items-center gap-2">
            {i > 0 && <ChevronRight aria-hidden="true" />}
            {i === items.length - 1 ? (
              <span aria-current="page">{label}</span>
            ) : href ? (
              <a href={href} className="py-3 text-primary underline">
                {label}
              </a>
            ) : (
              label
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
