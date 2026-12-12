import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink } from '@/components/Form';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket as TicketShell, TicketBody, TicketHeader } from '@/components/Ticket';
import { kindLook, TicketMain } from '@/components/TicketLook';
import { cityDayNo, dayDate } from '@/data/dates';
import { useLive } from '@/data/repo';
import { getTickets, TICKET_KINDS } from '@/data/tickets';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space } from '@/theme/tokens';

/** Biletler: every stored ticket and reservation, by day. Opens offline. */
export default function Wallet() {
  const db = useDb();
  const { trip, days, me } = useTrip();
  const tickets = useLive(() => getTickets(db, trip.id), [trip.id]);
  if (!tickets || !me) return null;

  const active = tickets.filter((t) => !t.used_by);
  const used = tickets.filter((t) => t.used_by);

  const dayLabel = (dayId: string | null) => {
    const d = days.find((x) => x.id === dayId);
    if (!d) return 'Tarihsiz';
    const date = dayDate(trip.start_date, d.idx);
    return date ? `${date.getDate()}.${date.getMonth() + 1} ${d.city}` : `${d.city} ${cityDayNo(days, d)}. gün`;
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        <BackLink label="Bugün" />
        <Display size={50} style={{ lineHeight: 50 }} accessibilityRole="header">
          Biletler
        </Display>
        <Body style={{ marginTop: 4 }}>Hepsi telefonda, internet gerekmez.</Body>
      </View>

      <View style={{ marginTop: space.lg, gap: 14 }}>
        {active.length === 0 && (
          <Hand color={people[me].color} size={16} style={{ marginHorizontal: space.lg }}>
            henüz bilet yok. PDF ya da ekran görüntüsü ekleyebilirsin
          </Hand>
        )}
        {active.map((t) => (
          <Press key={t.id} haptic="light" onPress={() => router.push({ pathname: '/bilet/[id]', params: { id: t.id } })} accessibilityLabel={`${TICKET_KINDS[t.kind].title}, ${t.title}`}>
            <TicketShell>
              <TicketHeader title={TICKET_KINDS[t.kind].title} right={dayLabel(t.day_id)} bg={kindLook[t.kind].bg} fg={kindLook[t.kind].fg} />
              <TicketBody>
                <TicketMain t={t} compact />
              </TicketBody>
              <Perforation />
              <TicketBody roundBottom style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
                <Label color={palette.ink}>{t.code ? `Kod ${t.code}` : t.seat ?? ' '}</Label>
                <Label>{t.files ? `${t.files} dosya` : 'dosya yok'}</Label>
              </TicketBody>
            </TicketShell>
          </Press>
        ))}
      </View>

      <View style={{ marginHorizontal: space.lg, marginTop: 14 }}>
        <Button label="Bilet ekle" icon="plus" variant="dashed" onPress={() => router.push({ pathname: '/bilet-duzenle/[id]', params: { id: 'yeni' } })} />
      </View>

      {used.length > 0 && (
        <View style={{ marginHorizontal: space.lg, marginTop: space.xl, gap: 6 }}>
          <Display size={24} accessibilityRole="header">
            Koçanı kopanlar
          </Display>
          {used.map((t) => (
            <Press
              key={t.id}
              onPress={() => router.push({ pathname: '/bilet/[id]', params: { id: t.id } })}
              accessibilityLabel={`${t.title}, kullanıldı`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.paper, borderRadius: 5, padding: 12, opacity: 0.75, transform: [{ rotate: '-0.6deg' }] }}>
              <Display size={20} style={{ flex: 1 }}>
                {t.origin && t.destination ? `${t.origin} - ${t.destination}` : t.title}
              </Display>
              <Hand color={people[t.used_by!].color}>{dayLabel(t.day_id)}</Hand>
            </Press>
          ))}
        </View>
      )}
    </Screen>
  );
}
