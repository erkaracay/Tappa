import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { DayRail } from '@/components/DayRail';
import { Star } from '@/components/Decor';
import { Drawer } from '@/components/Drawer';
import { LimonBuddy } from '@/components/LimonBuddy';
import { TripBar } from '@/components/TripBar';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Scribble } from '@/components/Scribble';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { cityDayNo, dayDate, longDate, railLabel, todayIndex } from '@/data/dates';
import { italyTime } from '@/data/transit';
import { TransitInfo, useStopRoute } from '@/components/TransitInfo';
import { getDayPlaces, getStay, toggleVisited, useLive, type PlaceWithNotes } from '@/data/repo';
import { getTickets, TICKET_KINDS, type Ticket as TicketRow } from '@/data/tickets';
import { kindLook } from '@/components/TicketLook';
import { useDb, useTrip, useTripState } from '@/data/trip';
import { Body, Display, Hand } from '@/theme/Text';
import { fonts, palette, people, space, type PersonId } from '@/theme/tokens';

/** Bugün: what the app opens on during the trip. */
export default function Today() {
  const { trip, me } = useTripState();
  if (!me) return <Redirect href="/kim" />;
  if (!trip) return <Redirect href="/geziler" />;
  return <TripToday key={trip.id} />;
}

function TripToday() {
  const db = useDb();
  const { trip, days, me } = useTrip();
  const [sel, setSel] = useState(() => todayIndex(trip.start_date, days.length));
  const day = days[Math.min(sel, days.length - 1)];
  const places = useLive(() => (day ? getDayPlaces(db, day.id) : Promise.resolve([])), [day?.id]);
  const allTickets = useLive(() => getTickets(db, trip.id), [trip.id]);
  const stay = useLive(() => (day ? getStay(db, trip.id, day.city) : Promise.resolve(null)), [trip.id, day?.city]);

  if (!me) return null;
  if (!day || !places || !allTickets || stay === undefined) return null;

  const next = places.find((p) => !p.visited_by);
  const rest = places.filter((p) => p !== next);
  const date = longDate(trip.start_date, day.idx);
  const toggle = (p: PlaceWithNotes) => toggleVisited(db, p.id, me);
  const dayTickets = allTickets.filter((t) => t.day_id === day.id && !t.used_by);
  const ticketFor = (placeId: string) => allTickets.find((t) => t.place_id === placeId);
  const looseTickets = dayTickets.filter((t) => !t.place_id || !places.some((p) => p.id === t.place_id));

  return (
    <Screen
      footer={
        <Drawer
          items={[
            { label: 'Biletler', icon: 'ticket', onPress: () => router.push('/cuzdan') },
            { label: 'Yerler', icon: 'pin', onPress: () => router.push('/yerler') },
          ]}
        />
      }
    >
      <TripBar />
      <DayRail
        days={days.map((d) => ({ key: d.id, ...railLabel(trip.start_date, d) }))}
        selected={day.id}
        onSelect={(id) => setSel(days.findIndex((d) => d.id === id))}
        onEdit={() => router.push('/gezi')}
      />

      {/* Keyed by day so switching days plays a short entrance instead of a hard cut. */}
      <Animated.View key={day.id} entering={FadeIn.duration(180)}>
        <View
          style={{
            paddingHorizontal: space.lg,
            paddingTop: 14,
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <Press
            haptic="none"
            onPress={() => router.push({ pathname: '/gun/[id]', params: { id: day.id } })}
            accessibilityLabel={`${day.city} gün planı`}
            style={{ flexShrink: 1 }}
          >
            <Display size={66} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {day.city}
            </Display>
            <Body style={{ marginTop: 2 }}>
              {date ? `${date}, ` : ''}
              {cityDayNo(days, day)}. gün
            </Body>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 }}>
              <Body color={palette.navy} style={{ fontFamily: fonts.bodyBold }}>
                Günün planı
              </Body>
              <Icon name="arrow" size={16} color={palette.navy} strokeWidth={2.4} />
            </View>
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 22 }}>
            <Star size={20} rotate={-10} />
            <Star size={13} rotate={14} color={palette.navy} />
            <LimonBuddy size={40} color={people[me].color} />
          </View>
        </View>

        {next ? (
          <Animated.View key={next.id} entering={FadeInDown.duration(240)}>
            <NextStop
              place={next}
              prev={
                places
                  .slice(0, places.indexOf(next))
                  .reverse()
                  .find((p) => p.lat != null) ?? null
              }
              arriveBy={italyTime(dayDate(trip.start_date, day.idx), next.time)}
              me={me}
              stay={stay}
              ticketId={ticketFor(next.id)?.id}
              onVisited={() => toggle(next)}
            />
          </Animated.View>
        ) : (
          <Ticket style={{ marginTop: space.md }}>
            <TicketHeader title={places.length ? 'Gün bitti' : 'Boş gün'} />
            <TicketBody roundBottom style={{ gap: 12, paddingBottom: 14 }}>
              <Hand color={people[me].color} size={16}>
                {places.length ? 'hepsinin üstü çizildi. afiyet olsun' : `${day.city.toLocaleLowerCase('tr')} için bu güne bir şey koyalım`}
              </Hand>
              <Button
                label="Yeni yer ekle"
                icon="plus"
                onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', day: day.id, city: day.city } })}
              />
              {!places.length && (
                <Button
                  label="İstek listesinden seç"
                  icon="pin"
                  variant="dashed"
                  display={false}
                  height={48}
                  onPress={() => router.push({ pathname: '/yerler', params: { pick: day.id } })}
                />
              )}
            </TicketBody>
          </Ticket>
        )}

        {looseTickets.length > 0 && (
          <View style={{ marginHorizontal: space.lg, marginTop: 14, gap: 6 }}>
            <Display size={24} accessibilityRole="header">
              Bugünün biletleri
            </Display>
            {looseTickets.map((t) => (
              <DayTicket key={t.id} t={t} />
            ))}
          </View>
        )}

        {rest.length > 0 && (
          <View style={{ marginHorizontal: space.lg, marginTop: 14 }}>
            <Display size={24} style={{ marginBottom: 6, letterSpacing: 0.5 }} accessibilityRole="header">
              Günün kalanı
            </Display>
            <View style={{ gap: 6 }}>
              {rest.map((p, i) => (
                <Animated.View key={p.id} entering={FadeInDown.delay(40 * i).duration(220)}>
                  <Coupon
                    key={p.id}
                    time={p.time}
                    name={p.name}
                    visitedBy={p.visited_by}
                    me={me}
                    onPress={() => router.push({ pathname: '/yer/[id]', params: { id: p.id } })}
                    onToggleVisited={() => toggle(p)}
                  />
                </Animated.View>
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
      </Animated.View>
    </Screen>
  );
}

function DayTicket({ t }: { t: TicketRow }) {
  const look = kindLook[t.kind];
  return (
    <Press
      onPress={() => router.push({ pathname: '/bilet/[id]', params: { id: t.id } })}
      accessibilityLabel={`${TICKET_KINDS[t.kind].title}, ${t.title}`}
      style={{ flexDirection: 'row', minHeight: 56, backgroundColor: palette.paper, borderRadius: 5, overflow: 'hidden' }}
    >
      <View style={{ width: 76, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }}>
        {t.time ? (
          <Display size={24} color={look.fg}>
            {t.time}
          </Display>
        ) : (
          <Icon name={look.icon} size={22} color={look.fg} />
        )}
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: space.md }}>
        <Display size={21}>{t.origin && t.destination ? `${t.origin} - ${t.destination}` : t.title}</Display>
      </View>
      <View style={{ justifyContent: 'center', paddingRight: space.md }}>
        <Icon name="ticket" size={22} />
      </View>
    </Press>
  );
}

function NextStop({
  place,
  prev,
  arriveBy,
  stay,
  me,
  ticketId,
  onVisited,
}: {
  place: PlaceWithNotes;
  prev: PlaceWithNotes | null;
  arriveBy?: string;
  stay: PlaceWithNotes | null;
  me: PersonId;
  ticketId?: string;
  onVisited: () => void;
}) {
  const route = useStopRoute(place, prev, arriveBy, stay);
  // Same start as our route. Maps falls back to "Your location" when there is no origin.
  const o = route.origin;
  const origin = o
    ? o.placeId
      ? `&origin=${encodeURIComponent(o.name)}&origin_place_id=${o.placeId}`
      : `&origin=${o.at.lat},${o.at.lng}`
    : '';
  return (
    <Ticket style={{ marginTop: space.md }}>
      <TicketHeader title="Sıradaki durak" right={place.time ? undefined : 'Saat yok'} />
      <Press
        haptic="none"
        onPress={() => router.push({ pathname: '/yer/[id]', params: { id: place.id } })}
        accessibilityLabel={`${place.name} düzenle`}
      >
        <TicketBody>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {place.time && <Display size={76}>{place.time}</Display>}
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
      <TicketBody style={{ paddingTop: 0 }}>
        <TransitInfo place={place} t={route} arriveBy={arriveBy} color={people[me].color} />
      </TicketBody>
      <Perforation />
      <TicketBody roundBottom style={{ flexDirection: 'row', gap: 10, paddingBottom: 14 }}>
        <Button
          label="Git"
          iconAfter="arrow"
          flex={1.2}
          onPress={() =>
            Linking.openURL(
              `https://www.google.com/maps/dir/?api=1${origin}&destination=${encodeURIComponent(`${place.name}, ${place.city}`)}${place.google_place_id ? `&destination_place_id=${place.google_place_id}` : ''}&travelmode=transit`,
            )
          }
        />
        {ticketId ? (
          <Button
            label="Bileti aç"
            icon="ticket"
            variant="outline"
            display={false}
            flex={1}
            onPress={() => router.push({ pathname: '/bilet/[id]', params: { id: ticketId } })}
          />
        ) : (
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
            }}
          >
            <Icon name="check" size={20} color={people[me].color} strokeWidth={2.6} />
            <Display size={22} color={people[me].color} style={{ letterSpacing: 0.8 }}>
              Gezdik
            </Display>
          </Press>
        )}
      </TicketBody>
      {ticketId && (
        <Press
          onPress={onVisited}
          haptic="medium"
          accessibilityLabel={`${place.name} gezildi olarak işaretle`}
          style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <Icon name="pen" size={18} color={people[me].color} />
          <Body style={{ fontFamily: fonts.bodyBold }} color={people[me].color}>
            Gezdik, üstünü çiz
          </Body>
        </Press>
      )}
    </Ticket>
  );
}
