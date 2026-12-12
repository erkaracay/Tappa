/** Turkish-aware uppercase: i to İ and ı to I, whatever the device locale. */
export function upperTr(s: string): string {
  return s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
}
