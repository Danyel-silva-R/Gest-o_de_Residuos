import type { Preview } from '@storybook/react-vite';
import { AccessibilityProvider, scales } from '@/shared/accessibility/AccessibilityProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import '@/shared/theme/base.css';
import './preview.css';

document.documentElement.lang = 'pt-BR';
const preview: Preview = {
  globalTypes: {
    appearance: {
      description: 'Tema',
      toolbar: {
        title: 'Tema',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Claro' },
          { value: 'dark', title: 'Escuro' },
          { value: 'system', title: 'Sistema' },
          { value: 'light-high', title: 'Claro · alto contraste' },
          { value: 'dark-high', title: 'Escuro · alto contraste' },
        ],
      },
    },
    scale: {
      description: 'Texto',
      toolbar: {
        title: 'Texto',
        icon: 'zoom',
        dynamicTitle: true,
        items: scales.map((n) => ({ value: String(n), title: n.toLocaleString('pt-BR') + '%' })),
      },
    },
    motion: {
      description: 'Movimento',
      toolbar: {
        title: 'Movimento',
        items: [
          { value: 'normal', title: 'Sistema' },
          { value: 'reduce', title: 'Reduzido' },
        ],
      },
    },
  },
  initialGlobals: {
    a11y: { manual: new URLSearchParams(location.search).has('playwright') },
    appearance: 'light',
    scale: '100',
    motion: 'normal',
  },
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    a11y: { test: 'error' },
    options: {
      storySort: {
        order: [
          'Foundations',
          'Primitives',
          'Forms',
          'Navigation',
          'Data Display',
          'Feedback',
          'Overlays',
          'Accessibility',
          'Layouts',
        ],
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      const mode = String(globals.appearance);
      const theme = mode.startsWith('dark') ? 'dark' : mode === 'system' ? 'system' : 'light';
      const scale = scales.find((n) => String(n) === String(globals.scale)) ?? 100;
      return (
        <ThemeProvider key={[mode, scale, globals.motion].join('-')} preview={theme}>
          <AccessibilityProvider
            preview={{
              scale,
              contrast: mode.endsWith('-high'),
              motion: globals.motion === 'reduce',
            }}
          >
            <div className="catalog" lang="pt-BR">
              <Story />
            </div>
          </AccessibilityProvider>
        </ThemeProvider>
      );
    },
  ],
};
export default preview;
