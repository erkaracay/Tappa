import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import type { PlaceWithNotes } from '@/data/repo';
import { minusMinutes, useTransit } from '@/data/transit';
import { useDb } from '@/data/trip';
import { hasMapsKey, type TransitLeg } from '@/lib/google';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { fonts, line, palette, space } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { RouteStrip } from './RouteStrip';
import { Icon } from './Icon';
import { Press } from './Press';

type StopPlace = Pick<PlaceWithNotes, 'name' | 'lat' | 'lng' | 'google_place_id'>;
const pin = (p: StopPlace | null | undefined) =>
  p && p.lat != null && p.lng != null ? { name: p.name, at: { lat: p.lat, lng: p.lng }, placeId: p.google_place_id } : null;

/** Route to a stop: from the previous stop, else here (in the city), else the stay. */
export function useStopRoute(place: StopPlace, prev: StopPlace | null, arriveBy?: string, stay?: StopPlace | null) {
  const db = useDb();
  const to = pin(place)?.at ?? null;
  return useTransit(db, to, pin(prev), arriveBy, pin(stay));
}

export type StopRoute = ReturnType<typeof useStopRoute>;

/**
 * Steps in order and the total for getting to the next stop, from Google
 * Routes. Shows what to do when a location is missing or you are not there yet.
 */
export function TransitInfo({
  place,
  t,
  arriveBy,
  color = palette.navy,
}: {
  place: PlaceWithNotes;
  t: StopRoute;
  arriveBy?: string;
  /** The reader's pen colour, for the handwritten hint. */
  color?: string;
}) {
  const to = place.lat != null && place.lng != null;
  if (!hasMapsKey()) return null;
  if (!to) {
    return (
      <Press
        onPress={() => router.push({ pathname: '/yer/[id]', params: { id: place.id } })}
        accessibilityLabel="Yerin konumunu bul"
        style={{ marginTop: space.md, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="pin" size={18} color={palette.coralDeep} />
        <Body color={palette.coralDeep} style={{ fontFamily: fonts.bodyBold }}>
          Haritada bul, süreler gelsin
        </Body>
      </Press>
    );
  }
  if (t.gap) {
    return (
      <View style={{ marginTop: space.md, gap: 2 }}>
        <Hand color={color} size={15}>
          {`${t.gap.from.toLocaleLowerCase('tr')} buradan ${t.gap.km.toLocaleString('tr')} km uzakta`}
        </Hand>
        <Body size={13} color={palette.inkSoft}>
          Şehirler arası yolu bilet olarak ekle. Buraya varınca GİT seni bulunduğun yerden götürür.
        </Body>
      </View>
    );
  }
  if (t.far) {
    return (
      <View style={{ marginTop: space.md, gap: 2 }}>
        <Hand color={color} size={15}>
          {`${place.city.toLocaleLowerCase('tr')} şehrine varınca yol tarifi burada çıkar`}
        </Hand>
        <Body size={13} color={palette.inkSoft}>
          Konaklama biletini bir yere bağlarsan ilk durağa oradan hesaplarım.
        </Body>
      </View>
    );
  }
  if (t.needsLocation) {
    return (
      <Press onPress={t.askLocation} accessibilityLabel="Konumumdan hesapla" style={{ marginTop: space.md, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="walk" size={18} color={palette.navy} />
        <Body color={palette.navy} style={{ fontFamily: fonts.bodyBold }}>
          Konumumdan nasıl giderim?
        </Body>
      </Press>
    );
  }
  if (!t.route) {
    return (
      <View style={{ marginTop: space.md, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {t.loading ? <ActivityIndicator color={palette.ink} /> : null}
        <Body size={13}>{t.loading ? 'Süre hesaplanıyor' : t.error}</Body>
      </View>
    );
  }

  const r = t.route;
  const rides = r.legs.filter((l): l is Extract<TransitLeg, { mode: 'transit' }> => l.mode === 'transit');
  const ride = rides[0];
  const legs = r.legs.length ? r.legs : [{ mode: 'walk', minutes: r.minutes } as TransitLeg];
  const said = `Sırayla: ${legs.map((l) => (l.mode === 'walk' ? `${l.minutes} dakika yürü` : `${l.line} ${l.vehicle} ${l.stops} durak`)).join(', sonra ')}`;
  const note = [
    t.fromLabel ? `${t.fromLabel} çıkışlı.` : null,
    ride
      ? `${ride.from} durağından ${[ride.line, ride.vehicle.toLocaleLowerCase('tr')].filter(Boolean).join(' ')}${ride.headsign ? `, ${ride.headsign} yönü` : ''}.`
      : 'Hep yürüyüş, taşıt yok.',
    arriveBy && place.time ? `En geç ${minusMinutes(place.time, r.minutes)}'de çıkın.` : null,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <View style={{ marginTop: space.md }}>
      <View style={{ borderTopWidth: line.width, borderColor: palette.ink }}>
        <RouteStrip legs={legs} label={said} />
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: palette.butter, borderTopWidth: line.width, borderBottomWidth: line.width, borderColor: palette.ink }}>
        <Cell label="Toplam" value={`${r.minutes} dk`} />
        <Dashed direction="vertical" />
        <Cell label="Aktarma" value={rides.length > 1 ? String(rides.length - 1) : 'yok'} />
        {ride?.departs ? (
          <>
            <Dashed direction="vertical" />
            <Cell label={ride.from.length > 12 ? 'Kalkış' : `${ride.from} kalkış`} value={ride.departs} wide />
          </>
        ) : null}
      </View>
      <Hand color={color} size={15} style={{ marginTop: 6 }}>
        {note}
      </Hand>
      {t.stale && (
        <Body size={13} color={palette.inkSoft} style={{ marginTop: 2 }}>
          İnternet yok, son bilinen süre.
        </Body>
      )}
    </View>
  );
}

function Cell({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <View style={{ flex: wide ? 1.5 : 1, paddingHorizontal: 10, paddingTop: 6, paddingBottom: 4 }}>
      <Label color={palette.ink} style={{ fontFamily: fonts.bodyBold, fontSize: 13 }} numberOfLines={1}>
        {label}
      </Label>
      <Display size={24} numberOfLines={1}>
        {value}
      </Display>
    </View>
  );
}
