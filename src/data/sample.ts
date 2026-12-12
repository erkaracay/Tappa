import type { PersonId } from '@/theme/tokens';
import type { Note } from '@/components/Coupon';

/**
 * Demo data for the skeleton. Trip dates are not set yet, so these are
 * placeholders; the real data layer (expo-sqlite, then Supabase) replaces
 * this file in the next PRs.
 */

export type Stop = {
  id: string;
  time: string;
  name: string;
  notes: Note[];
  visitedBy: PersonId | null;
  walk?: string;
};

export const sampleDays = [
  { key: '05-13', day: 13, weekday: 'ÇAR' },
  { key: '05-14', day: 14, weekday: 'PER' },
  { key: '05-15', day: 15, weekday: 'CUM' },
  { key: '05-16', day: 16, weekday: 'CMT' },
  { key: '05-17', day: 17, weekday: 'PAZ' },
  { key: '05-18', day: 18, weekday: 'PZT' },
  { key: '05-19', day: 19, weekday: 'SAL' },
];

export const sampleCity: Record<string, { city: string; dayNo: number; long: string }> = {
  '05-13': { city: 'Roma', dayNo: 1, long: '13 Mayıs Çarşamba' },
  '05-14': { city: 'Roma', dayNo: 2, long: '14 Mayıs Perşembe' },
  '05-15': { city: 'Roma', dayNo: 3, long: '15 Mayıs Cuma' },
  '05-16': { city: 'Floransa', dayNo: 4, long: '16 Mayıs Cumartesi' },
  '05-17': { city: 'Floransa', dayNo: 5, long: '17 Mayıs Pazar' },
  '05-18': { city: 'Venedik', dayNo: 6, long: '18 Mayıs Pazartesi' },
  '05-19': { city: 'Venedik', dayNo: 7, long: '19 Mayıs Salı' },
};

export const sampleStops: Stop[] = [
  { id: 's1', time: '09:30', name: 'Colosseo', notes: [{ by: 'ezgi', text: 'arena katı iyi ki almışız' }], visitedBy: 'ezgi' },
  { id: 's2', time: '11:40', name: 'Trevi Çeşmesi', notes: [{ by: 'erkin', text: 'kalabalıktı ama değdi' }], visitedBy: 'erkin' },
  { id: 's3', time: '15:00', name: 'Galleria Borghese', notes: [{ by: 'ezgi', text: 'Bernini salonu önce' }], visitedBy: null },
  { id: 's4', time: '17:30', name: 'Pincio terası', notes: [{ by: 'erkin', text: 'manzara için. kahve orada' }], visitedBy: null, walk: 'yürü 12 dk' },
  { id: 's5', time: '20:00', name: 'Akşam yemeği', notes: [], visitedBy: null, walk: '[restoran]' },
];

export const sampleTrain = {
  kind: 'Tren bileti',
  date: '16 Mayıs Cmt',
  from: { city: 'Roma', station: 'Termini', time: '09:10' },
  to: { city: 'Firenze', station: 'S.M.N.', time: '10:46' },
  coach: '[vagon]',
  seat: '[koltuk]',
  pnr: '[PNR kodu]',
  note: { by: 'ezgi' as PersonId, text: 'koridor bana kalsın' },
};
