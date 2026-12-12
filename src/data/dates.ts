import type { Day } from './repo';

const WD = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];
const WD_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Parse YYYY-MM-DD as a local date. */
export function parseDate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayDate(start: string | null, idx: number) {
  if (!start) return null;
  const d = parseDate(start);
  d.setDate(d.getDate() + idx);
  return d;
}

/** Rail cell: date and short weekday, or "1. GÜN" when dates are not set. */
export function railLabel(start: string | null, day: Day) {
  const d = dayDate(start, day.idx);
  return d ? { big: String(d.getDate()), small: WD[d.getDay()] } : { big: String(day.idx + 1), small: 'GÜN' };
}

/** "14 Mayıs Perşembe" or null when dates are not set. */
export function longDate(start: string | null, idx: number) {
  const d = dayDate(start, idx);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${WD_LONG[d.getDay()]}` : null;
}

export function shortDate(d: Date) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Which day is "today": the matching trip day, else the first. */
export function todayIndex(start: string | null, count: number) {
  if (!start) return 0;
  const diff = Math.round((new Date().setHours(0, 0, 0, 0) - parseDate(start).getTime()) / 86400000);
  return diff >= 0 && diff < count ? diff : 0;
}

/** Day number within its city: "Roma, 2. gün". */
export function cityDayNo(days: Day[], day: Day) {
  return days.filter((d) => d.city === day.city && d.idx <= day.idx).length;
}

/** Accepts "9", "930", "9:30", "09.30" and returns "09:30", or null. */
export function normalizeTime(s: string): string | null {
  const t = s.trim().replace('.', ':');
  if (!t) return null;
  let h: number, m: number;
  if (t.includes(':')) {
    const [a, b] = t.split(':');
    h = Number(a);
    m = Number(b || 0);
  } else if (t.length <= 2) {
    h = Number(t);
    m = 0;
  } else {
    h = Number(t.slice(0, t.length - 2));
    m = Number(t.slice(-2));
  }
  if (!Number.isInteger(h) || !Number.isInteger(m) || h > 23 || m > 59 || h < 0 || m < 0) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
