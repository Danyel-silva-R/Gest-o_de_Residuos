import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { HealthPanel } from '@/areas/dev/HealthPanel';
import { ApiError } from '@/shared/api/errors';
import { healthy } from '@/mocks/fixtures/health';

const meta = {
  title: 'HTTP/Diagnóstico',
  component: HealthPanel,
  args: {
    mocked: true,
    origin: 'http://localhost:3001',
    fetching: false,
    onRetry: () => {},
    onCancel: () => {},
  },
  render: function Example(args) {
    const [state, setState] = useState<'initial' | 'cancelled' | 'success'>('initial');
    return (
      <HealthPanel
        {...args}
        fetching={state === 'initial' && args.fetching}
        cancelled={state === 'cancelled'}
        error={state === 'initial' ? args.error : null}
        data={state === 'success' ? healthy : args.data}
        onRetry={() => setState('success')}
        onCancel={() => setState('cancelled')}
      />
    );
  },
} satisfies Meta<typeof HealthPanel>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Carregamento: Story = { args: { fetching: true } };
export const Conexao: Story = { args: { error: new ApiError('network') } };
export const Invalida: Story = { args: { error: new ApiError('invalid') } };
export const Sucesso: Story = { args: { data: healthy } };
