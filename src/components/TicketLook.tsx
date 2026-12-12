import { View } from 'react-native';

import type { Ticket, TicketKind } from '@/data/tickets';
import { TICKET_KINDS } from '@/data/tickets';
import { Body, Display } from '@/theme/Text';
import { palette } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';

/** Header band colour per ticket kind, from the palette only. */
export const kindLook: Record<TicketKind, { bg: string; fg: string; icon: IconName }> = {
  tren: { bg: palette.butter, fg: palette.ink, icon: 'train' },
  ucak: { bg: palette.butter, fg: palette.ink, icon: 'plane' },
  otobus: { bg: palette.butter, fg: palette.ink, icon: 'bus' },
  giris: { bg: palette.navy, fg: palette.white, icon: 'ticket' },
  restoran: { bg: palette.coral, fg: palette.white, icon: 'fork' },
  konaklama: { bg: palette.ink, fg: palette.paper, icon: 'bed' },
  diger: { bg: palette.navyFaded, fg: palette.white, icon: 'ticket' },
};

/** The big middle of a ticket: route for transport, title and time otherwise. */
export function TicketMain({ t, compact }: { t: Ticket; compact?: boolean }) {
  const k = TICKET_KINDS[t.kind];
  if (k.transport && t.origin && t.destination) {
    const big = compact ? 34 : 44;
    return (
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <End city={t.origin} time={t.time} big={big} />
          <View style={{ flex: 1, marginTop: big * 0.4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ flex: 1, borderTopWidth: 2, borderColor: palette.coralDeep, borderStyle: 'dashed' }} />
            <Icon name={kindLook[t.kind].icon} size={20} color={palette.coralDeep} />
            <View style={{ flex: 1, borderTopWidth: 2, borderColor: palette.coralDeep, borderStyle: 'dashed' }} />
          </View>
          <End city={t.destination} time={t.arrive_time} big={big} right />
        </View>
        {t.title && t.title !== k.title ? <Body style={{ marginTop: 4 }}>{t.title}</Body> : null}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {t.time && (
        <Display size={compact ? 48 : 64} style={{ lineHeight: compact ? 46 : 60 }}>
          {t.time}
        </Display>
      )}
      <View style={{ flex: 1 }}>
        <Display size={compact ? 25 : 32}>{t.title}</Display>
      </View>
    </View>
  );
}

function End({ city, time, right, big }: { city: string; time: string | null; right?: boolean; big: number }) {
  return (
    <View style={{ alignItems: right ? 'flex-end' : 'flex-start', maxWidth: '42%' }}>
      <Display size={big} style={{ lineHeight: big }} numberOfLines={1} adjustsFontSizeToFit>
        {city}
      </Display>
      {time ? (
        <Display size={big * 0.75} style={{ lineHeight: big * 0.8 }}>
          {time}
        </Display>
      ) : null}
    </View>
  );
}
