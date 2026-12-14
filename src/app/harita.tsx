import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dashed } from '@/components/Dashed';
import { Icon, type IconName } from '@/components/Icon';
import { DayMap } from '@/components/map/DayMap';
import type { DayMapHandle, MapLine, MapStop } from '@/components/map/types';
import { Press } from '@/components/Press';
import { Scribble } from '@/components/Scribble';
import { cityDayNo, dayDate, todayIndex } from '@/data/dates';
import { useDayRoutes, type DayPoint, type Hop } from '@/data/dayRoutes';
import { getDayPlaces, getStay, useLive, type PlaceWithNotes } from '@/data/repo';
import { italyTime, km, CITY_KM } from '@/data/transit';
import { useDb, useTrip } from '@/data/trip';
import { CITY_CENTER, hasMapsKey, type TransitLeg } from '@/lib/google';
import { mapsDirections } from '@/lib/mapsLink';
import { decodePolyline } from '@/lib/polyline';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { fonts, line, palette, people, radius, space, type PersonId } from '@/theme/tokens';

const CARD_H = 118;
const GAP = 10;
const ITALY = { lat: 42.5, lng: 12.5 };

/** Harita: the day's stops on a Google map with the real routes between them. */
export default function DayMapScreen() {
  const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
  const db = useDb();
  const { trip, days, me } = useTrip();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.min(width - 56, 360);

  const [dayId, setDayId] = useState(() => dayParam ?? days[todayIndex(trip.start_date, days.length)]?.id);
  const dayIdx = Math.max(0, days.findIndex((d) => d.id === dayId));
  const day = days[dayIdx];
  const places = useLive(() => (day ? getDayPlaces(db, day.id) : Promise.resolve([])), [day?.id]);
  const stay = useLive(() => (day ? getStay(db, trip.id, day.city) : Promise.resolve(null)), [trip.id, day?.city]);

  const map = useRef<DayMapHandle>(null);
  const list = useRef<FlatList<PlaceWithNotes>>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showsUser, setShowsUser] = useState(false);

  // Show the blue dot only if the user already allowed location; never ask on open.
  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => setShowsUser(p.granted))
      .catch(() => {});
  }, []);

  const date = day ? dayDate(trip.start_date, day.idx) : null;
  const next = places?.find((p) => !p.visited_by) ?? null;
  const located = useMemo(() => (places ?? []).filter((p) => p.lat != null && p.lng != null), [places]);
  const stayPoint = stay && stay.lat != null && stay.lng != null && located[0] && km({ lat: stay.lat, lng: stay.lng! }, { lat: located[0].lat!, lng: located[0].lng! }) <= CITY_KM
    ? { id: 'stay', at: { lat: stay.lat, lng: stay.lng! } }
    : null;
  const points: DayPoint[] = [
    ...(stayPoint ? [stayPoint] : []),
    ...located.map((p) => ({ id: p.id, at: { lat: p.lat!, lng: p.lng! }, arriveBy: italyTime(date, p.time) })),
  ];
  const hops = useDayRoutes(db, points);
  const hopTo = (id: string) => hops.find((h) => h.to.id === id) ?? null;

  if (!day || !places || stay === undefined || !me) return null;

  const visited = new Set(places.filter((p) => p.visited_by).map((p) => p.id));
  const stops: MapStop[] = places.flatMap((p, i) =>
    p.lat != null && p.lng != null
      ? [{ id: p.id, n: i + 1, name: p.name, at: { lat: p.lat, lng: p.lng }, next: p.id === next?.id, visitedBy: p.visited_by }]
      : [],
  );
  const lines = hops.flatMap((h) => hopLines(h, visited.has(h.to.id)));

  const focusStop = (id: string, from: 'map' | 'card') => {
    setFocusId(id);
    const s = stops.find((x) => x.id === id);
    if (s) map.current?.focus(s.at);
    if (from === 'map') {
      const i = places.findIndex((p) => p.id === id);
      if (i >= 0) list.current?.scrollToIndex({ index: i, animated: true, viewPosition: 0.5 });
    }
  };

  const go = (d: number) => {
    const nd = days[dayIdx + d];
    if (!nd) return;
    setFocusId(null);
    setDayId(nd.id);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const top = insets.top + 8;
  const barH = 56;
  const bottomH = CARD_H + 24 + Math.max(insets.bottom, 12);

  return (
    <View style={{ flex: 1, backgroundColor: palette.ground }}>
      <DayMap
        key={day.id}
        ref={map}
        stops={stops}
        stay={stayPoint && stay ? { name: stay.name, at: stayPoint.at } : null}
        lines={lines}
        focusId={focusId}
        onPressStop={(id) => focusStop(id, 'map')}
        padding={{ top: top + barH, bottom: bottomH }}
        fallback={CITY_CENTER[day.city] ?? ITALY}
        showsUser={showsUser}
      />

      {/* Top: back, the day with arrows to the neighbouring days, find me. */}
      <View style={{ position: 'absolute', top, left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <RoundButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View
          style={{
            flex: 1,
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: palette.butter,
            borderWidth: line.width,
            borderColor: palette.ink,
            borderRadius: radius.ticket,
          }}
        >
          <Press haptic="light" onPress={() => go(-1)} disabled={dayIdx === 0} accessibilityLabel="Önceki gün" style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', opacity: dayIdx === 0 ? 0.25 : 1 }}>
            <Icon name="back" size={20} strokeWidth={2.4} />
          </Press>
          <Animated.View key={day.id} entering={FadeIn.duration(160)} style={{ flex: 1, alignItems: 'center' }}>
            <Display size={23} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
              {`${day.city}, ${cityDayNo(days, day)}. gün`}
            </Display>
          </Animated.View>
          <Press haptic="light" onPress={() => go(1)} disabled={dayIdx === days.length - 1} accessibilityLabel="Sonraki gün" style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', opacity: dayIdx === days.length - 1 ? 0.25 : 1 }}>
            <Icon name="arrow" size={20} strokeWidth={2.4} />
          </Press>
        </View>
        <RoundButton
          icon="locate"
          label="Neredeyim"
          onPress={async () => {
            const p = await Location.requestForegroundPermissionsAsync();
            if (!p.granted) return;
            setShowsUser(true);
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            map.current?.focus({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          }}
        />
      </View>

      {stops.length === 0 && (
        <Animated.View
          key={`empty-${day.id}`}
          entering={FadeInDown.duration(220)}
          style={{
            position: 'absolute',
            top: top + barH + 24,
            left: space.xl,
            right: space.xl,
            backgroundColor: palette.paper,
            borderWidth: line.width,
            borderColor: palette.ink,
            borderRadius: radius.ticket,
            padding: space.lg,
            transform: [{ rotate: '-1.5deg' }],
          }}
        >
          <Hand color={people[me].color} size={16}>
            {places.length
              ? 'bu günün yerlerinin konumu yok. bir yere dokunup haritada bul, burada çıksın'
              : `${day.city.toLocaleLowerCase('tr')} için bu güne bir yer koyunca harita dolar`}
          </Hand>
        </Animated.View>
      )}

      {/* Bottom: the day's stops as coupons. Swipe to fly between them. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) }}>
        <FlatList
          key={day.id}
          ref={list}
          data={places}
          keyExtractor={(p) => p.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardW + GAP}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: (width - cardW) / 2, gap: GAP }}
          // Open on the next stop, not on the ones already crossed out.
          initialScrollIndex={next ? places.indexOf(next) : undefined}
          getItemLayout={(_, index) => ({ length: cardW + GAP, offset: (cardW + GAP) * index, index })}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / (cardW + GAP));
            const p = places[Math.min(Math.max(i, 0), places.length - 1)];
            if (p && p.id !== focusId) focusStop(p.id, 'card');
          }}
          renderItem={({ item, index }) => (
            <StopCard
              place={item}
              n={index + 1}
              width={cardW}
              me={me}
              next={item.id === next?.id}
              hop={hopTo(item.id)}
              focused={item.id === focusId}
              onPress={() => {
                if (item.id === focusId || item.lat == null) router.push({ pathname: '/yer/[id]', params: { id: item.id } });
                else {
                  focusStop(item.id, 'card');
                  list.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
                }
              }}
              onGo={() => {
                const h = hopTo(item.id);
                const prev = h ? (h.from.id === 'stay' ? stay : places.find((p) => p.id === h.from.id)) : null;
                const origin = h && prev ? { name: prev.name, at: h.from.at, placeId: prev.google_place_id } : null;
                Linking.openURL(mapsDirections(item, origin));
              }}
            />
          )}
          ListFooterComponent={
            <Press
              onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', day: day.id, city: day.city } })}
              accessibilityLabel="Yer ekle"
              style={{
                width: places.length ? 120 : cardW,
                height: CARD_H,
                borderRadius: radius.ticket,
                borderWidth: line.width,
                borderStyle: 'dashed',
                borderColor: palette.ink,
                backgroundColor: palette.paper,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <Icon name="plus" size={24} />
              <Display size={20}>Yer ekle</Display>
            </Press>
          }
        />
      </View>
    </View>
  );
}

/** Lines for one hop: rides in their signage colour, walks dotted. A plain dashed line until the route arrives. */
function hopLines(h: Hop, done: boolean): MapLine[] {
  const key = `${h.from.id}>${h.to.id}`;
  const segs = h.route?.segments ?? [];
  if (!segs.length) {
    return [{ key, points: [h.from.at, h.to.at], color: palette.navyFaded, width: 3, dashed: true }];
  }
  return segs.map((s, i) => {
    const points = decodePolyline(s.path);
    if (s.mode === 'walk') return { key: `${key}-${i}`, points, color: done ? palette.navyFaded : palette.ink, width: 4, dashed: true };
    return { key: `${key}-${i}`, points, color: done ? palette.navyFaded : (s.color ?? palette.navy), width: 5, outline: !done };
  });
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: palette.paper,
        borderWidth: line.width,
        borderColor: palette.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={22} strokeWidth={2.2} />
    </Press>
  );
}

type Ride = Extract<TransitLeg, { mode: 'transit' }>;

/** How you get to this stop, in one line: minutes and the first ride. */
function HopLine({ hop, fromStay }: { hop: Hop | null; fromStay: boolean }) {
  if (!hop) return null;
  if (km(hop.from.at, hop.to.at) > CITY_KM) {
    return <Label numberOfLines={1}>Uzak, şehirler arası</Label>;
  }
  const r = hop.route;
  if (!r) {
    return <Label numberOfLines={1}>{hop.loading ? 'Süre hesaplanıyor' : hasMapsKey() ? 'Süre yok, internet gelince' : ''}</Label>;
  }
  const rides = r.legs.filter((l): l is Ride => l.mode === 'transit');
  const ride = rides[0];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name={ride ? (ride.kind === 'BUS' ? 'bus' : 'train') : 'walk'} size={16} color={palette.inkSoft} />
      <Body size={13} color={palette.inkSoft} numberOfLines={1} style={{ flexShrink: 1 }}>
        {`${fromStay ? 'Konaklamadan ' : ''}${r.minutes} dk`}
        {ride ? '' : ' yürü'}
        {rides.length > 1 ? `, ${rides.length - 1} aktarma` : ''}
      </Body>
      {ride?.line ? (
        <View style={{ backgroundColor: ride.color ?? palette.navy, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1 }}>
          <Body size={12} color={ride.textColor ?? palette.white} style={{ fontFamily: fonts.bodyBold }} numberOfLines={1}>
            {ride.line}
          </Body>
        </View>
      ) : null}
    </View>
  );
}

function StopCard({
  place,
  n,
  width,
  me,
  next,
  hop,
  focused,
  onPress,
  onGo,
}: {
  place: PlaceWithNotes;
  n: number;
  width: number;
  me: PersonId;
  next: boolean;
  hop: Hop | null;
  focused: boolean;
  onPress: () => void;
  onGo: () => void;
}) {
  const done = !!place.visited_by;
  const onMap = place.lat != null;
  const stubBg = done ? palette.navyFaded : next ? palette.butter : palette.navy;
  const stubFg = next && !done ? palette.ink : palette.white;
  return (
    <View
      style={{
        width,
        height: CARD_H,
        flexDirection: 'row',
        backgroundColor: palette.paper,
        borderRadius: radius.ticket,
        borderWidth: line.width,
        borderColor: palette.ink,
        overflow: 'hidden',
        transform: [{ translateY: focused ? -4 : 0 }],
      }}
    >
      <View style={{ width: 58, backgroundColor: stubBg, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Display size={34} color={stubFg}>
          {String(n)}
        </Display>
        {place.time ? (
          <Display size={17} color={stubFg}>
            {place.time}
          </Display>
        ) : null}
      </View>
      <Dashed direction="vertical" />
      <Press
        haptic="none"
        onPress={onPress}
        accessibilityLabel={`${n}. durak, ${place.name}${done ? ', gezildi' : ''}. ${focused ? 'Ayrıntı için dokun.' : 'Haritada göster.'}`}
        style={{ flex: 1, paddingHorizontal: space.md, paddingVertical: 10, justifyContent: 'center', gap: 6 }}
      >
        {next && !done ? (
          <Label color={palette.coralDeep} style={{ fontFamily: fonts.bodyBold }}>
            SIRADAKİ
          </Label>
        ) : null}
        <Scribble done={done} color={people[place.visited_by ?? me].color} seed={place.name}>
          <Display size={23} numberOfLines={2}>
            {place.name}
          </Display>
        </Scribble>
        {onMap ? (
          <HopLine hop={hop} fromStay={hop?.from.id === 'stay'} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="pin" size={15} color={palette.coralDeep} />
            <Body size={13} color={palette.coralDeep} style={{ fontFamily: fonts.bodyBold }}>
              Haritada yok, konumunu bul
            </Body>
          </View>
        )}
      </Press>
      {onMap && !done ? (
        <Press
          haptic="medium"
          onPress={onGo}
          accessibilityLabel={`${place.name}, Google Haritalar'da yol tarifi`}
          style={{ width: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.coral, gap: 2 }}
        >
          <Icon name="arrow" size={22} color={palette.white} strokeWidth={2.6} />
          <Display size={16} color={palette.white}>
            Git
          </Display>
        </Press>
      ) : null}
    </View>
  );
}
