import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import type { PlaceWithNotes } from '@/data/repo';
import { minusMinutes, useTransit } from '@/data/transit';
import { useDb } from '@/data/trip';
import { hasMapsKey, type TransitLeg } from '@/lib/google';
import { Body, Display, Label } from '@/theme/Text';
import { fonts, line, palette, space } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Icon } from './Icon';
import { Press } from './Press';

function Cell({ icon, label, value, highlight }: { icon?: 'walk' | 'bus' | 'train'; label: string; value: string; highlight?: boolean }) {
  return (
    <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 7, paddingBottom: 6, backgroundColor: highlight ? palette.butter : 'transparent' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {icon && <Icon name={icon} size={16} />}
        <Label color={palette.ink} style={{ fontFamily: fonts.bodyBold, fontSize: 13 }} numberOfLines={1}>
          {label}
        </Label>
      </View>
      <Display size={25}>{value}</Display>
    </View>
  );
}

function vehicleIcon(l: Extract<TransitLeg, { mode: 'transit' }>) {
  const v = l.vehicle.toLowerCase();
  return v.includes('otobüs') || v.includes('bus') || v.includes('tram') ? 'bus' : 'train';
}

/**
 * Walk / line / total for getting to the next stop, from Google Routes.
 * Shows what to do when a location is missing.
 */
export function TransitInfo({ place, prev, arriveBy }: { place: PlaceWithNotes; prev: PlaceWithNotes | null; arriveBy?: string }) {
  const db = useDb();
  const to = place.lat != null && place.lng != null ? { lat: place.lat, lng: place.lng } : null;
  const from = prev && prev.lat != null && prev.lng != null ? { name: prev.name, at: { lat: prev.lat, lng: prev.lng } } : null;
  const t = useTransit(db, to, from, arriveBy);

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
  const firstWalk = r.legs.find((l) => l.mode === 'walk');
  const rides = r.legs.filter((l): l is Extract<TransitLeg, { mode: 'transit' }> => l.mode === 'transit');
  const ride = rides[0];
  return (
    <View style={{ marginTop: space.md }}>
      <View style={{ flexDirection: 'row', borderTopWidth: line.width, borderBottomWidth: line.width, borderColor: palette.ink }}>
        {ride ? (
          <>
            {firstWalk && <Cell icon="walk" label="Yürü" value={`${firstWalk.minutes} dk`} />}
            {firstWalk && <Dashed direction="vertical" />}
            <Cell icon={vehicleIcon(ride)} label={`${ride.line} ${ride.vehicle}`.trim()} value={`${ride.stops} durak`} />
          </>
        ) : (
          <Cell icon="walk" label="Yürüyerek" value={`${r.minutes} dk`} />
        )}
        <Dashed direction="vertical" />
        <Cell label={rides.length > 1 ? `${rides.length} aktarma` : 'Toplam'} value={`${r.minutes} dk`} highlight />
      </View>
      <Body size={13} style={{ marginTop: 6 }}>
        {[
          t.fromLabel ? `${t.fromLabel} çıkışlı.` : null,
          ride ? `${ride.from} durağından${ride.departs ? ` ${ride.departs}` : ''}${ride.headsign ? `, ${ride.headsign} yönü` : ''}.` : null,
          arriveBy && place.time ? `En geç ${minusMinutes(place.time, r.minutes)}'de çıkın.` : null,
          t.stale ? 'İnternet yok, son bilinen süre.' : null,
        ]
          .filter(Boolean)
          .join(' ')}
      </Body>
    </View>
  );
}
