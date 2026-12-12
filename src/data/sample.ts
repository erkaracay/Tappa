import type { PersonId } from '@/theme/tokens';

/** Demo ticket shown until the wallet (next PR) stores real ones. */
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
