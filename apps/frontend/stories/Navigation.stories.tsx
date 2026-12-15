import { useState } from 'react';
import { Breadcrumb, DropdownMenu, Tabs } from '@/shared/ui/navigation/navigation';
export default { title: 'Navigation/Patterns', tags: ['autodocs'] };
export const TabsExample = {
  name: 'Tabs',
  render: () => (
    <Tabs
      label="Seções"
      items={[
        { label: 'Resumo', value: 'a', content: 'Visão resumida' },
        { label: 'Detalhes', value: 'b', content: 'Informações adicionais' },
      ]}
    />
  ),
};
function Menu() {
  const [chosen, setChosen] = useState('');
  return (
    <>
      <DropdownMenu
        label="Opções"
        items={['Copiar', 'Duplicar', 'Mover'].map((label) => ({
          label,
          onSelect: () => setChosen(label),
          disabled: label === 'Mover',
        }))}
      />
      <output>{chosen}</output>
    </>
  );
}
export const DropdownMenuExample = { name: 'DropdownMenu', render: () => <Menu /> };
export const BreadcrumbExample = {
  name: 'Breadcrumb',
  render: () => <Breadcrumb items={[{ label: 'Início', href: '#inicio' }, { label: 'Exemplo' }]} />,
};
