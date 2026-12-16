# 11 · Biblioteca compartilhada

O código pertence ao pacote apps/frontend. A integração shadcn/ui segue o modelo de código local com components.json (new-york, TypeScript, CSS variables, Lucide e aliases @/). Não se executou inicialização automática sobre os temas. As adaptações locais usam Radix UI quando é necessário coordenar foco, portais ou navegação, HTML nativo para controles convencionais, CVA para variantes e cn para classes. O catálogo de referência está em [Storybook](13_STORYBOOK.md).

## Inventário de 30 componentes

Importe pelo caminho correspondente em @/shared/ui, sem dependências de áreas funcionais. Os campos aceitam atributos HTML compatíveis e usam o ref nativo do React 19 quando encaminhado.

| Arquivo | Exportações | Contrato |
|---|---|---|
| primitives/button | Button, IconButton | children, atributos de button, variant, size e loading. IconButton exige label e usa size icon. Tipo padrão button. |
| forms/PasswordInput | PasswordInput | Reutiliza Input com endAction para exibir ou ocultar a senha. Exige current-password ou new-password em autoComplete. |
| forms/fields | Label, Input, Textarea, Select | Label aceita htmlFor. Os outros exigem label e aceitam description e error. Select usa option nativo e opção inicial para instrução. |
| forms/fields | Checkbox, Switch | Mesmas mensagens, checked ou defaultChecked, onChange, disabled, required. Switch tem papel switch. |
| forms/fields | RadioGroup | name único e options com value, label e disabled opcional. value ou defaultValue, onChange, label, description, error, disabled e required. |
| data-display/display | Card, Separator | Contêiner div e divisor hr com atributos nativos e className. |
| data-display/display | Badge, Avatar | Badge recebe children e variant. Avatar recebe name acessível e src opcional com iniciais de reserva. |
| overlays/overlays | Dialog, Sheet, Popover | trigger focalizável, title, description e children opcional. Sheet é um diálogo lateral. Popover não é modal. |
| overlays/overlays | AlertDialog, Tooltip | AlertDialog exige trigger, title, description, confirmLabel e onConfirm. Tooltip recebe trigger e text complementar. |
| navigation/navigation | Tabs | label, items com value, label, content e disabled opcional. defaultValue opcional. |
| navigation/navigation | DropdownMenu, Breadcrumb | Menu com label e items de label, onSelect e disabled opcional. Caminho com items de label e href opcional, último item é a página atual. |
| feedback/feedback | Alert, Toast | title, description e variant. Toast controlado por open e onOpenChange. |
| feedback/feedback | Spinner, Skeleton, Progress | Primeiros dois são decorativos. Skeleton aceita className. Progress exige label e value numérico limitado a 0–100. |
| feedback/feedback | EmptyState | title, description, icon e action opcionais nos dois últimos. |
| feedback/feedback | ErrorState, LoadingState | Erro com title, message e onRetry opcional. Carregamento com label opcional. |

## Variantes

- Button aceita primary, secondary, outline, ghost, destructive e link. Tamanhos sm, md, lg e icon. Padrões primary e md. loading desativa o botão e preserva o nome com aria-busy.
- Badge aceita default, secondary, outline, success, warning, destructive, information, purple e neutral. Não há correspondência a entidades do servidor.
- Alert e Toast aceitam information, success, warning e error. O padrão é information. O ícone acompanha o texto.
- O token danger-ink fornece vermelho de leitura em superfície clara e segue error nos demais temas. A escala de camadas adiciona modal, popup e toast em 40, 50 e 60.

## Exemplos

```tsx
import { Button } from '@/shared/ui/primitives/button'
import { Input } from '@/shared/ui/forms/fields'
import { Dialog } from '@/shared/ui/overlays/overlays'

<Dialog trigger={<Button variant="outline">Abrir</Button>}
  title="Exemplo" description="Confira o texto informado.">
  <Input label="Título" required description="Use um título curto." />
</Dialog>
```

Consulte stories/*.stories.tsx para usos controlados, erros, conteúdo extenso e exemplos isolados. Veja também as [convenções](12_COMPONENT_GUIDELINES.md).

## Tabelas e coleções

A [extensão administrativa](37_ADMINISTRATIVE_COMPONENTS.md) inclui DataTable, Pages, Results e PeriodFields, com ordenação e paginação locais quando aplicáveis.
