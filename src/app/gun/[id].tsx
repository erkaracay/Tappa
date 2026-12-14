import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { BackLink } from '@/components/Form';
import { Screen } from '@/components/Screen';
import { cityDayNo, longDate } from '@/data/dates';
import { getDayPlaces, toggleVisited, useLive } from '@/data/repo';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand } from '@/theme/Text';
import { people, space } from '@/theme/tokens';

/** Day plan: every stop as a coupon, crossed out in the marker's colour. */
export default function DayPlan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const { trip, days, me } = useTrip();
  const day = days.find((d) => d.id === id);
  const places = useLive(() => getDayPlaces(db, id), [id]);
  if (!day || !places || !me) return null;
  const date = longDate(trip.start_date, day.idx);

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        <BackLink label="Bugün" />
        <Display size={50} accessibilityRole="header">
          {`${day.city}, ${cityDayNo(days, day)}. gün`}
        </Display>
        {date && <Body style={{ marginTop: 4 }}>{date}</Body>}
      </View>
      {places.length > 0 && (
        <View style={{ marginHorizontal: space.lg, marginTop: space.md }}>
          <Button
            label="Haritada gör"
            icon="map"
            variant="butter"
            height={52}
            onPress={() => router.push({ pathname: '/harita', params: { day: day.id } })}
          />
        </View>
      )}
      <View style={{ marginHorizontal: space.lg, marginTop: space.lg, gap: 10 }}>
        {places.length === 0 && (
          <Hand color={people[me].color} size={16} style={{ marginBottom: 4 }}>
            bu gün boş. istek listesinden seç ya da yeni yer yaz
          </Hand>
        )}
        {places.map((p) => (
          <Coupon
            key={p.id}
            time={p.time}
            name={p.name}
            notes={p.notes}
            visitedBy={p.visited_by}
            me={me}
            onPress={() => router.push({ pathname: '/yer/[id]', params: { id: p.id } })}
            onToggleVisited={() => toggleVisited(db, p.id, me)}
          />
        ))}
        <Button
          label="Yeni kupon, yer ekle"
          icon="plus"
          variant="dashed"
          onPress={() => router.push({ pathname: '/yer/[id]', params: { id: 'yeni', day: day.id, city: day.city } })}
        />
        <Button
          label="İstek listesinden seç"
          icon="star"
          variant="outline"
          display={false}
          height={48}
          onPress={() => router.push({ pathname: '/yerler', params: { pick: day.id } })}
        />
      </View>
    </Screen>
  );
}
