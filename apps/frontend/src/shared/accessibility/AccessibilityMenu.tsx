import { Accessibility, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useRef } from 'react';
import { ThemeSwitcher } from '@/shared/theme/ThemeSwitcher';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { scales, useAccessibility } from './AccessibilityProvider';

export function AccessibilityMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { setTheme } = useTheme();
  const { options, update, reset, systemMotion, systemContrast } = useAccessibility();
  const index = scales.indexOf(options.scale);
  const change = (step: number) => update({ scale: scales[index + step] ?? options.scale });
  return (
    <>
      <button
        type="button"
        className="control"
        title="Acessibilidade"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Accessibility aria-hidden="true" />
        Acessibilidade
      </button>
      <dialog ref={dialog} aria-labelledby="access-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="access-title">Acessibilidade</h2>
          <button className="control" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </div>
        <h3>Tema</h3>
        <ThemeSwitcher />
        <h3>Tamanho do texto</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="control"
            aria-label="Diminuir texto"
            disabled={index === 0}
            onClick={() => change(-1)}
          >
            <Minus aria-hidden="true" />
          </button>
          <output className="grow text-center font-semibold" aria-label="Escala de texto">
            {options.scale.toLocaleString('pt-BR')}%
          </output>
          <button
            className="control"
            aria-label="Aumentar texto"
            disabled={index === scales.length - 1}
            onClick={() => change(1)}
          >
            <Plus aria-hidden="true" />
          </button>
          <button className="control" onClick={() => update({ scale: 100 })}>
            Texto padrão
          </button>
        </div>
        <div className="my-4 border-y border-line py-2">
          {(
            [
              ['contrast', 'Alto contraste', systemContrast],
              ['motion', 'Reduzir animações', systemMotion],
            ] as const
          ).map(([key, label, system]) => (
            <label className="setting" key={key}>
              <input
                type="checkbox"
                checked={options[key] || system}
                disabled={system}
                onChange={(e) => update({ [key]: e.target.checked })}
              />
              {label}
              {system ? ' (ativo pelo sistema)' : ''}
            </label>
          ))}
        </div>
        <button
          className="control w-full"
          onClick={() => {
            reset();
            setTheme('system');
          }}
        >
          <RotateCcw aria-hidden="true" />
          Restaurar todas as preferências
        </button>
      </dialog>
    </>
  );
}
