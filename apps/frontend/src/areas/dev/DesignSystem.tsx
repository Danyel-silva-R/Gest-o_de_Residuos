import { Button } from '@/shared/ui/primitives/button';
import {
  ArrowRight,
  Check,
  CircleCheck,
  Layers,
  MoveHorizontal,
  Palette,
  Settings2,
  Shapes,
  Type,
} from 'lucide-react';
import { useTheme } from '@/shared/theme/ThemeProvider';
import './gallery.css';

const palette = [
  ['primary', 'Principal'],
  ['primary-hover', 'Interação'],
  ['primary-subtle', 'Destaque'],
  ['background', 'Fundo'],
  ['surface', 'Superfície'],
  ['foreground', 'Texto'],
  ['muted', 'Neutro'],
  ['border', 'Divisão'],
];
const states = [
  ['green', 'Verde'],
  ['blue', 'Azul'],
  ['amber', 'Âmbar'],
  ['red', 'Vermelho'],
  ['purple', 'Roxo'],
  ['gray', 'Cinza'],
];
const samples = [
  ['text-title', 'Título principal', '32 / 600'],
  ['text-page', 'Título de página', '24 / 600'],
  ['text-section', 'Título de seção', '20 / 600'],
  ['text-card', 'Título de card', '16 / 600'],
  ['text-body', 'Texto padrão', '14 / 400'],
  ['text-button', 'Botão', '14 / 500'],
  ['text-caption', 'Legenda', '12 / 400'],
  ['text-indicator', '128', '32 / 600'],
];
export function DesignSystem() {
  const { theme } = useTheme();
  return (
    <div className="gallery">
      <p className="kicker">
        <Layers aria-hidden="true" />
        Design System
      </p>
      <h1 className="mt-3">Fundamentos visuais</h1>
      <p className="mt-2 text-muted-foreground">
        Use os controles do cabeçalho para comparar temas, contraste e tamanho do texto.
      </p>
      <div className="gallery-grid">
        <section>
          <h2>
            <Palette />
            Paleta semântica
          </h2>
          <div className="swatches">
            {palette.map(([name, label]) => (
              <div key={name}>
                <div className="swatch" style={{ backgroundColor: 'var(--' + name + ')' }} />
                <strong>{label}</strong>
                <code>--{name}</code>
              </div>
            ))}
          </div>
          <h3>Estados visuais</h3>
          <div className="states">
            {states.map(([name, label]) => (
              <span key={name}>
                <i style={{ backgroundColor: 'var(--' + name + ')' }} />
                {label}
                <code>--{name}</code>
              </span>
            ))}
          </div>
        </section>
        <section>
          <h2>
            <Type />
            Tipografia
          </h2>
          <div className="flex justify-between gap-2 text-muted-foreground text-caption">
            <strong>Inter Variable</strong>
            <span>Base em px / Peso</span>
          </div>
          {samples.map(([cls, label, info]) => (
            <div key={cls} className="sample">
              <span className={cls}>{label}</span>
              <code>{info}</code>
            </div>
          ))}
        </section>
        <section>
          <h2>
            <Settings2 />
            Controles e foco
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button>
              Principal <ArrowRight />
            </Button>
            <Button variant="outline">Secundário</Button>
            <Button disabled>Inativo</Button>
          </div>
          <code className="mt-3">--primary · --input · --disabled</code>
          <label className="mt-6 block font-medium">
            Campo de exemplo
            <input className="demo-field focus-example" defaultValue="Foco visível" />
          </label>
          <code className="mt-3">--focus · --focus-size · --focus-gap</code>
          <h3>Cartão com sombra</h3>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
            <CircleCheck className="text-primary" />
            <div>
              <strong>Preferência de tema</strong>
              <code>--shadow-panel</code>
            </div>
            <span className="ml-auto flex items-center gap-1 rounded-lg bg-primary-subtle p-2 text-primary">
              <Check />
              {theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Escuro' : 'Claro'}
            </span>
          </div>
        </section>
        <section>
          <h2>
            <MoveHorizontal />
            Espaçamento
          </h2>
          <div className="ruler">
            {[4, 8, 12, 16, 20, 24, 32, 40, 48, 64].map((size) => (
              <div key={size}>
                <div style={{ height: size / 16 + 'rem' }} />
                <code>{size}</code>
              </div>
            ))}
          </div>
          <code className="mt-3">--spacing · unidade de 0,25 rem</code>
          <h2 className="mt-8">
            <Shapes />
            Arredondamentos
          </h2>
          <div className="shapes">
            {['sm', 'lg', 'xl', '2xl', 'circle'].map((r) => (
              <div key={r}>
                <div style={{ borderRadius: 'var(--radius-' + r + ')' }} />
                <code>{r}</code>
              </div>
            ))}
          </div>
          <code className="mt-3">--radius-* · 4, 8, 12, 16 px e circular</code>
        </section>
      </div>
    </div>
  );
}
