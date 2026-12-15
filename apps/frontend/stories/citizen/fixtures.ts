import type { Cleaning, Municipality, Profile, ServiceRequest } from '@/areas/citizen/models';
export const places: Municipality[] = [
  { name: 'Vila das Folhas', neighborhoods: ['Jardim do Sol', 'Lago Azul'] },
  { name: 'Serra do Ipê', neighborhoods: ['Pomar Verde'] },
];
export const city = 'Vila das Folhas';
export const profile: Profile = {
  name: 'Cidadão de exemplo',
  email: 'exemplo@example.invalid',
  communication: 'Não definida',
};
export const active: ServiceRequest = {
  id: 'ativo',
  protocol: 'DEMO-008',
  created: '2026-12-09',
  location: 'Rua de Exemplo, Jardim do Sol',
  description: 'Contêiner para limpeza de um quintal.',
  status: 'Em atendimento',
  updated: '14/12/2026 às 09h',
  next: 'Retirada do contêiner',
  delivery: '14/12/2026 às 09h',
  plannedPickup: '16/12/2026',
  actions: ['extend', 'collect', 'cancel'],
  events: [
    { phase: 'past', title: 'Pedido registrado', date: '09/12/2026 às 10h' },
    { phase: 'past', title: 'Atendimento agendado', date: '11/12/2026 às 14h' },
    {
      phase: 'current',
      title: 'Contêiner entregue',
      date: '14/12/2026 às 09h',
      details: 'O contêiner está no local indicado.',
    },
    { phase: 'future', title: 'Retirada prevista', date: '16/12/2026' },
  ],
};
export const current: ServiceRequest[] = [
  active,
  {
    id: 'fila',
    protocol: 'DEMO-007',
    status: 'Em fila',
    created: '2026-12-10',
    location: 'Lago Azul',
    next: 'Aguardar disponibilidade',
  },
  {
    id: 'agendada',
    protocol: 'DEMO-006',
    status: 'Agendada',
    created: '2026-12-08',
    plannedDelivery: '18/12/2026',
    location: 'Jardim do Sol',
  },
  {
    id: 'pendente',
    protocol: 'DEMO-005',
    status: 'Pendente',
    created: '2026-12-07',
    location: 'Lago Azul',
    next: 'Análise da Secretaria',
  },
  { id: 'aprovada', protocol: 'DEMO-004', status: 'Aprovada', created: '2026-12-01' },
];
export const past: ServiceRequest[] = [
  {
    id: 'concluida',
    protocol: 'DEMO-003',
    status: 'Concluída',
    created: '2026-11-02',
    location: 'Lago Azul',
    delivery: '06/11/2026',
    pickup: '08/11/2026',
  },
  {
    id: 'rejeitada',
    protocol: 'DEMO-002',
    status: 'Rejeitada',
    created: '2026-10-01',
    location: 'Jardim do Sol',
  },
  {
    id: 'cancelada',
    protocol: 'DEMO-001',
    status: 'Cancelada',
    created: '2026-09-10',
    location: 'Lago Azul',
  },
];
export const schedule: Cleaning[] = [
  {
    id: 'a',
    municipality: city,
    district: 'Jardim do Sol',
    date: '2026-12-17',
    status: 'Programada',
    description: 'Limpeza de vias e espaços públicos.',
    updated: '12/12/2026',
  },
  {
    id: 'b',
    municipality: city,
    district: 'Lago Azul',
    date: '2026-12-18',
    status: 'Programação alterada',
    description: 'Limpeza da praça do bairro.',
    updated: '14/12/2026',
  },
  {
    id: 'c',
    municipality: city,
    district: 'Jardim do Sol',
    date: '2026-12-18',
    status: 'Cancelada',
    description: 'Limpeza de área verde.',
  },
  {
    id: 'd',
    municipality: 'Serra do Ipê',
    district: 'Pomar Verde',
    date: '2026-12-21',
    status: 'Programada',
    description: 'Limpeza da avenida principal.',
  },
];
