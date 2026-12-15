import {
  Checkbox,
  Input,
  Label,
  RadioGroup,
  Select,
  Switch,
  Textarea,
} from '@/shared/ui/forms/fields';
import { Board, Sample } from './Board';
export default { title: 'Forms/Fields', tags: ['autodocs'] };
export const InputExample = {
  name: 'Input',
  render: () => (
    <Input
      label="Título"
      required
      description="Use até 40 caracteres."
      placeholder="Digite um título"
    />
  ),
};
export const TextareaExample = {
  name: 'Textarea',
  render: () => <Textarea label="Descrição" rows={3} placeholder="Adicione detalhes" />,
};
export const LabelExample = {
  name: 'Label',
  render: () => (
    <Label htmlFor="example">
      Legenda
      <input id="example" className="mx-2 border border-input" />
    </Label>
  ),
};
export const CheckboxExample = {
  name: 'Checkbox',
  render: () => <Checkbox label="Mostrar legenda" defaultChecked />,
};
export const RadioGroupExample = {
  name: 'RadioGroup',
  render: () => (
    <RadioGroup
      label="Densidade"
      name="density"
      defaultValue="standard"
      options={[
        { value: 'standard', label: 'Padrão' },
        { value: 'compact', label: 'Compacta' },
      ]}
    />
  ),
};
export const SwitchExample = {
  name: 'Switch',
  render: () => <Switch label="Exibir detalhes" defaultChecked />,
};
export const SelectExample = {
  name: 'Select',
  render: () => (
    <Select label="Formato" defaultValue="">
      <option value="" disabled>
        Selecione uma opção
      </option>
      <option>Texto</option>
      <option>Imagem</option>
    </Select>
  ),
};
export const Conjunto = {
  render: () => (
    <Board title="Campos de formulário" description="Rótulos, instruções e mensagens de validação.">
      <div className="tiles">
        <Sample title="Entrada de dados">
          {InputExample.render()}
          {TextareaExample.render()}
          {SelectExample.render()}
        </Sample>
        <Sample title="Opções">
          {CheckboxExample.render()}
          {SwitchExample.render()}
          {RadioGroupExample.render()}
        </Sample>
      </div>
      <Sample title="Validação e disponibilidade">
        <div className="tiles">
          <Input label="Identificador" defaultValue="AB" error="Use pelo menos três caracteres." />
          <Input label="Referência" disabled defaultValue="Indisponível" />
        </div>
      </Sample>
    </Board>
  ),
};
