import { type ReactNode, createContext, useContext, useLayoutEffect, useState } from 'react';
import { readPreference, savePreference, useMedia } from '@/shared/theme/preferences';

export const scales = [100, 112.5, 125, 150, 200] as const;
type Options = { scale: (typeof scales)[number]; contrast: boolean; motion: boolean };
const defaults: Options = { scale: 100, contrast: false, motion: false };
function restore(): Options {
  const value = readPreference('gr.access');
  if (!value || typeof value !== 'object') return defaults;
  return {
    scale: scales.find((n) => 'scale' in value && value.scale === n) ?? 100,
    contrast: 'contrast' in value && value.contrast === true,
    motion: 'motion' in value && value.motion === true,
  };
}

type Settings = {
  options: Options;
  update: (change: Partial<Options>) => void;
  reset: () => void;
  systemMotion: boolean;
  systemContrast: boolean;
};
const Context = createContext<Settings | null>(null);
export function useAccessibility() {
  const value = useContext(Context);
  if (!value) throw new Error('AccessibilityProvider ausente');
  return value;
}

export function AccessibilityProvider({
  children,
  preview,
}: {
  children: ReactNode;
  preview?: Options;
}) {
  const [options, setOptions] = useState(() => preview ?? restore());
  const systemMotion = useMedia('(prefers-reduced-motion: reduce)');
  const systemContrast = useMedia('(prefers-contrast: more)');
  useLayoutEffect(() => {
    const root = document.documentElement.dataset;
    root.scale = String(options.scale);
    root.contrast = options.contrast || systemContrast ? 'high' : 'normal';
    root.motion = options.motion || systemMotion ? 'reduce' : 'normal';
    if (!preview) savePreference('gr.access', options);
  }, [options, systemMotion, systemContrast, preview]);
  return (
    <Context.Provider
      value={{
        options,
        update: (change) => setOptions((old) => ({ ...old, ...change })),
        reset: () => setOptions(defaults),
        systemMotion,
        systemContrast,
      }}
    >
      {children}
    </Context.Provider>
  );
}
