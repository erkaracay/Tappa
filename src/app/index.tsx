import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { DayRail } from '@/components/DayRail';
import { Limon, Star } from '@/components/Decor';
import { Drawer } from '@/components/Drawer';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Scribble } from '@/components/Scribble';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { cityDayNo, longDate, railLabel, todayIndex } from '@/data/dates';
import { getDayPlaces, toggleVisited, useLive, type PlaceWithNotes } from '@/data/repo';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand } from '@/theme/Text';
import { palette, people, space, type PersonId } from '@/theme/tokens';

/** Bugün: what the app opens on during the trip. */
export default function Today() {
  const db = useDb();
  const { trip, days, me } = useTrip();
  const [sel, setSel] = useState(() => todayIndex(trip.start_date, days.length));
  const day = days[Math.min(sel, days.length - 1)];
  const places = useLive(() => (day ? getDayPlaces(db, day.id) : Promise.resolve([])), [day?.id]);

  if (!me) return <Redirect href="/kim" />;
  if (!day || !places) return null;

  const next = places.find((p) => !p.visited_by);
  const rest = places.filter((p) => p !== next);
  const date = longDate(trip.start_date, day.idx);
  const toggle = (p: PlaceWithNotes) => toggleVisited(db, p.id, me);

  return (
    <Screen
      footer={
        <Drawer
          items={[
            { label: 'Biletler', icon: 'ticket', onPress: () => router.push('/bilet') },
            { label: 'Yerler', icon: 'pin', onPress: () => router.push('/yerler') },
          ]}
        />
      }>
      <DayRail
        days={days.map((d) => ({ key: d.id, ...railLabel(trip.start_date, d) }))}
        selected={day.id}
        onSelect={(id) => setSel(days.findIndex((d) => d.id === id))}
      />

      <View style={{ paddingHorizontal: space.lg, paddingTop: 14, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Press haptic="none" onPress={() => router.push({ pathname: '/gun/[id]', params: { id: day.id } })} accessibilityLabel={`${day.city} gün planı`} style={{ flexShrink: 1 }}>
          <Display size={66} style={{ lineHeight: 60 }} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
            {day.city}
          </Display>
          <Body style={{ marginTop: 2 }}>
            {date ? `${date}, ` : ''}
            {cityDayNo(days, day)}. gün
          </Body>
        </Press>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 22 }}>
          <Star size={20} rotate={-10} />
          <Star size={13} rotate={14} color={palette.navy} />
          <Press haptic="light" onPress={() => router.push('/gezi')} accessibilityLabel="Gezi ayarları">
            <Limon size={40} />
          </Press>
        </View>
      </View>

      {next ? (
        <NextStop place={next} me={me} onVisited={() => toggle(next)} />
      ) : (
        <Ticket style={{ marginTop: space.md }}>
          <TicketHeader title={places.length ? 'Gün bitti' : 'Boş gün'} />
          <TicketBody roundBottom style={{ gap: 12, paddingBottom: 14 }}>
            <Hand color={people[me].color} size={16}>
              {places.length ? 'hepsinin üstü çizildi. afiyet olsun' : 'bu güne henüz bir şey eklenmedi'}
            </Hand>
            <Button
              label="Yer ekle"
              icon="plus"
              onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', day: day.id, city: day.city } })}
            />
          </TicketBody>
        </Ticket>
      )}

      {rest.length > 0 && (
        <View style={{ marginHorizontal: space.lg, marginTop: 14 }}>
          <Display size={24} style={{ marginBottom: 6, letterSpacing: 0.5 }} accessibilityRole="header">
            Günün kalanı
          </Display>
          <View style={{ gap: 6 }}>
            {rest.map((p) => (
              <Coupon
                key={p.id}
                time={p.time}
                name={p.name}
                visitedBy={p.visited_by}
                me={me}
                onPress={() => router.push({ pathname: '/yer/[id]', params: { id: p.id } })}
                onToggleVisited={() => toggle(p)}
              />
            ))}
          </View>
        </View>
      )}
      {places.length > 0 && (
        <View style={{ marginHorizontal: space.lg, marginTop: 10 }}>
          <Button
            label="Yer ekle"
            icon="plus"
            variant="dashed"
            height={52}
            onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', day: day.id, city: day.city } })}
          />
        </View>
      )}
    </Screen>
  );
}

function NextStop({ place, me, onVisited }: { place: PlaceWithNotes; me: PersonId; onVisited: () => void }) {
  return (
    <Ticket style={{ marginTop: space.md }}>
      <TicketHeader title="Sıradaki durak" right={place.time ? undefined : 'Saat yok'} />
      <Press haptic="none" onPress={() => router.push({ pathname: '/yer/[id]', params: { id: place.id } })} accessibilityLabel={`${place.name} düzenle`}>
        <TicketBody>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {place.time && (
              <Display size={76} style={{ lineHeight: 70 }}>
                {place.time}
              </Display>
            )}
            <View style={{ flex: 1 }}>
              <Scribble done={!!place.visited_by} color={people[place.visited_by ?? me].color} seed={place.name}>
                <Display size={place.time ? 27 : 40}>{place.name}</Display>
              </Scribble>
              {place.notes.map((n) => (
                <Hand key={n.id} color={people[n.by].color} style={{ marginTop: 4 }}>
                  {n.text}
                </Hand>
              ))}
            </View>
          </View>
        </TicketBody>
      </Press>
      <Perforation />
      <TicketBody roundBottom style={{ flexDirection: 'row', gap: 10, paddingBottom: 14 }}>
        <Button
          label="Git"
          iconAfter="arrow"
          flex={1.2}
          onPress={() =>
            Linking.openURL(
              `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.name}, ${place.city}`)}&travelmode=transit`,
            )
          }
        />
        <Press
          haptic="medium"
          onPress={onVisited}
          accessibilityLabel={`${place.name} gezildi olarak işaretle`}
          style={{
            flex: 1,
            height: 56,
            borderRadius: 8,
            borderWidth: 2,
            borderColor: people[me].color,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 6,
          }}>
          <Icon name="check" size={20} color={people[me].color} strokeWidth={2.6} />
          <Display size={22} color={people[me].color} style={{ letterSpacing: 0.8 }}>
            Gezdik
          </Display>
        </Press>
      </TicketBody>
    </Ticket>
  );
}
