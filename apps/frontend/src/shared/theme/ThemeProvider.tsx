import { type ReactNode, createContext, useContext, useLayoutEffect, useState } from 'react';
import { readPreference, savePreference, useMedia } from './preferences';

type Theme = 'light' | 'dark' | 'system';
const Context = createContext<{ theme: Theme; setTheme: (theme: Theme) => void } | null>(null);
export function useTheme() {
  const value = useContext(Context);
  if (!value) throw new Error('ThemeProvider ausente');
  return value;
}

export function ThemeProvider({ children, preview }: { children: ReactNode; preview?: Theme }) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (preview) return preview;
    const saved = readPreference('gr.theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
  const dark = useMedia('(prefers-color-scheme: dark)');
  const resolved = theme === 'system' ? (dark ? 'dark' : 'light') : theme;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved;
    if (!preview) savePreference('gr.theme', theme);
  }, [resolved, theme, preview]);
  return <Context.Provider value={{ theme, setTheme }}>{children}</Context.Provider>;
}
