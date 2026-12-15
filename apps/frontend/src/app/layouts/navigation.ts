import {
  Building2,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  Container,
  FileClock,
  House,
  Layers,
  LayoutGrid,
  ListOrdered,
  type LucideIcon,
  MapPin,
  MessagesSquare,
  MonitorCheck,
  Settings,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  UserRoundCog,
  Users,
  Wrench,
} from 'lucide-react';

export type Destination = {
  id: string;
  label: string;
  icon: LucideIcon;
  group: string;
  available: boolean;
};
function group(name: string, items: [string, string, LucideIcon][]): Destination[] {
  return items.map(([id, label, icon]) => ({ id, label, icon, group: name, available: false }));
}
export const navigation = {
  citizen: group('Portal do cidadão', [
    ['inicio', 'Início', House],
    ['solicitacoes', 'Minhas solicitações', ClipboardList],
    ['cronograma', 'Cronograma', CalendarDays],
    ['perfil', 'Perfil', UserRound],
  ]),
  municipal: [
    ...group('Principal', [
      ['resumo', 'Visão geral', LayoutGrid],
      ['solicitacoes', 'Solicitações', ClipboardList],
      ['fila', 'Fila de atendimento', ListOrdered],
    ]),
    ...group('Operações', [
      ['conteineres', 'Contêineres', Container],
      ['agenda', 'Agenda', CalendarDays],
      ['cronogramas', 'Cronogramas de limpeza', Layers],
      ['ocorrencias', 'Ocorrências', TriangleAlert],
      ['manutencao', 'Manutenção', Wrench],
    ]),
    ...group('Administração', [
      ['funcionarios', 'Funcionários', Users],
      ['permissoes', 'Permissões', ShieldCheck],
      ['bairros', 'Bairros', MapPin],
      ['relatorios', 'Relatórios', ChartColumn],
      ['configuracoes', 'Configurações', Settings],
      ['whatsapp', 'Integração WhatsApp', MessagesSquare],
      ['auditoria', 'Auditoria', FileClock],
    ]),
  ],
  platform: group('Plataforma', [
    ['resumo', 'Visão geral', LayoutGrid],
    ['organizacoes', 'Organizações', Building2],
    ['administradores', 'Administradores', UserRoundCog],
    ['monitoramento', 'Monitoramento', MonitorCheck],
    ['auditoria', 'Auditoria', FileClock],
    ['configuracoes', 'Configurações', Settings],
  ]),
};
