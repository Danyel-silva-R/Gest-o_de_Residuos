export type Municipality = { name: string; neighborhoods: string[] };
export type Profile = { name?: string; email?: string; phone?: string; communication?: string };
export type Availability = {
  level: 'available' | 'limited' | 'unavailable' | 'unknown';
  updated?: string;
};
export type Cleaning = {
  id: string;
  municipality: string;
  district: string;
  date: string;
  description: string;
  status: string;
  guidance?: string;
  updated?: string;
};
export type Milestone = {
  phase: 'past' | 'current' | 'future';
  title: string;
  date?: string;
  details?: string;
};
export type Action = 'extend' | 'collect' | 'cancel';
export type Feedback = 'processing' | 'success' | 'failure';
export type ServiceRequest = {
  id: string;
  protocol?: string;
  status?: string;
  created?: string;
  location?: string;
  description?: string;
  notes?: string;
  updated?: string;
  next?: string;
  plannedDelivery?: string;
  plannedPickup?: string;
  delivery?: string;
  pickup?: string;
  events?: Milestone[];
  actions?: Action[];
};
export type Draft = Record<
  | 'municipality'
  | 'district'
  | 'street'
  | 'number'
  | 'extra'
  | 'landmark'
  | 'description'
  | 'notes',
  string
>;
export type Collection<T> = T[] | 'loading' | 'error';
export function dateLabel(iso: string) {
  const [year, month, day] = iso.split('-');
  return [day, month, year].join('/');
}
