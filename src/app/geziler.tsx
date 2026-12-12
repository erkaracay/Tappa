import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Limon, Star } from '@/components/Decor';
import { BackLink } from '@/components/Form';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { dayDate, shortDate } from '@/data/dates';
import type { TripSummary } from '@/data/repo';
import { useTripState } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space } from '@/theme/tokens';

function when(t: TripSummary) {
  if (!t.start_date) return 'Tarih belli değil';
  const a = dayDate(t.start_date, 0)!;
  const b = dayDate(t.start_date, Math.max(0, t.days - 1))!;
  return `${shortDate(a)} ile ${shortDate(b)} arası`;
}

/** Every trip on this phone, as a stack of tickets. Tap one to open it. */
export default function Trips() {
  const { trips, trip, me, openTrip } = useTripState();
  const color = me ? people[me].color : palette.ink;

  const open = async (id: string) => {
    await openTrip(id);
    router.dismissTo('/');
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        {trip ? <BackLink label="Geri" /> : <View style={{ height: 24 }} />}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Display size={50} accessibilityRole="header">
            Geziler
          </Display>
          <View style={{ paddingBottom: 14, flexDirection: 'row', gap: 2 }}>
            <Star size={18} rotate={-12} />
            <Star size={12} rotate={10} color={palette.navy} />
          </View>
        </View>
      </View>

      {trips.length === 0 ? (
        <View style={{ marginHorizontal: space.lg, marginTop: space.lg, gap: 10 }}>
          <Limon size={56} />
          <Hand color={color} size={18}>
            henüz bir gezi yok. ilkini açalım
          </Hand>
        </View>
      ) : (
        <View style={{ marginTop: space.lg, gap: 16 }}>
          {trips.map((t) => {
            const current = t.id === trip?.id;
            const cities = (t.cities ?? '').split('|').filter(Boolean);
            return (
              <Press key={t.id} haptic="light" onPress={() => open(t.id)} accessibilityLabel={`${t.name} gezisini aç`}>
                <Ticket>
                  <TicketHeader
                    title={current ? 'Şu an açık' : t.shared ? 'Ortak gezi' : 'Gezi'}
                    right={`${t.days} gün`}
                    bg={current ? palette.navy : palette.ink}
                  />
                  <TicketBody style={{ paddingVertical: 12 }}>
                    <Display size={40} numberOfLines={2}>
                      {t.name}
                    </Display>
                    <Body style={{ marginTop: 2 }}>{cities.join(', ')}</Body>
                  </TicketBody>
                  <Perforation />
                  <TicketBody roundBottom style={{ paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Label>{when(t)}</Label>
                    {t.shared ? <Label color={palette.coralDeep}>Ezgi ve Erkin</Label> : null}
                  </TicketBody>
                </Ticket>
              </Press>
            );
          })}
        </View>
      )}

      <View style={{ marginHorizontal: space.lg, marginTop: space.xl, gap: 12 }}>
        <Button label="Yeni gezi" icon="plus" onPress={() => router.push('/gezi-yeni')} />
        <Button label="Kodum var, ortak geziye katıl" variant="dashed" display={false} height={48} onPress={() => router.push('/katil')} />
      </View>
    </Screen>
  );
}
