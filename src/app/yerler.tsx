import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { BackLink, Chip } from '@/components/Form';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { cityDayNo } from '@/data/dates';
import { citiesOf, countByDay, getWishlist, movePlace, useLive } from '@/data/repo';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, radius, space } from '@/theme/tokens';

/**
 * Yerler: the wishlist per city, plus each day's count. With `pick` set
 * (coming from a day), tapping a place puts it on that day.
 */
export default function Places() {
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const db = useDb();
  const { trip, days, me } = useTrip();
  const pickDay = pick ? days.find((d) => d.id === pick) : undefined;
  const [city, setCity] = useState<string>(pickDay?.city ?? days[0].city);
  const wish = useLive(() => getWishlist(db, trip.id), [trip.id]);
  const counts = useLive(() => countByDay(db, trip.id), [trip.id]);
  if (!wish || !counts || !me) return null;
  const cities = [...new Set([...citiesOf(days), ...wish.map((p) => p.city)])];

  const cityWish = wish.filter((p) => p.city === city);
  const cityDays = days.filter((d) => d.city === city);

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        <BackLink label={pickDay ? 'Güne dön' : 'Bugün'} />
        <Display size={50} accessibilityRole="header">
          {pickDay ? `${pickDay.city}, ${cityDayNo(days, pickDay)}. güne ekle` : 'Yerler'}
        </Display>
        {!pickDay && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {cities.map((c) => (
              <Chip key={c} label={c} on={c === city} onPress={() => setCity(c)} />
            ))}
          </View>
        )}
      </View>

      {!pickDay && (
        <View style={{ marginHorizontal: space.lg, marginTop: space.lg, gap: 6 }}>
          <Display size={24} accessibilityRole="header">
            Günler
          </Display>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {cityDays.map((d) => {
              const c = counts[d.id];
              return (
                <Press
                  key={d.id}
                  onPress={() => router.push({ pathname: '/gun/[id]', params: { id: d.id } })}
                  accessibilityLabel={`${cityDayNo(days, d)}. gün, ${c?.n ?? 0} yer`}
                  style={{ width: 104, padding: 10, backgroundColor: palette.paper, borderRadius: radius.coupon + 1, gap: 2 }}>
                  <Display size={22}>{`${cityDayNo(days, d)}. gün`}</Display>
                  <Label>{c ? `${c.n} yer, ${c.done} gezildi` : 'boş'}</Label>
                </Press>
              );
            })}
          </View>
        </View>
      )}

      <View style={{ marginHorizontal: space.lg, marginTop: space.xl, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="star" size={20} color={palette.coral} />
          <Display size={24} accessibilityRole="header">
            {`İstek listesi, ${city}`}
          </Display>
        </View>
        {cityWish.length === 0 && (
          <Hand color={people[me].color} size={16}>
            {pickDay ? 'bu şehir için istek listesi boş' : 'gitmek istediğin yerleri buraya yaz, sonra bir güne koyarsın'}
          </Hand>
        )}
        {cityWish.map((p) => (
          <Coupon
            key={p.id}
            stub={pickDay ? 'Ekle' : 'İstek'}
            name={p.name}
            notes={p.notes}
            me={me}
            dim={!pickDay}
            onPress={
              pickDay
                ? async () => {
                    await movePlace(db, p.id, pickDay.id);
                    router.back();
                  }
                : () => router.push({ pathname: '/yer/[id]', params: { id: p.id } })
            }
          />
        ))}
        <Button
          label="Listeye yer ekle"
          icon="plus"
          variant="dashed"
          onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', city, day: pickDay?.id ?? '' } })}
        />
        {!pickDay && (
          <Body size={13} color={palette.inkSoft} style={{ marginTop: 4 }}>
            Bir yere dokunup gününü seçebilirsin.
          </Body>
        )}
      </View>
    </Screen>
  );
}
