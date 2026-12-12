import { router } from 'expo-router';
import { View } from 'react-native';

import { useTrip } from '@/data/trip';
import { useSync } from '@/data/useSync';
import { Display, Label } from '@/theme/Text';
import { line, people, radius, space } from '@/theme/tokens';
import { Icon } from './Icon';
import { Press } from './Press';

/**
 * The strip above the day rail: which trip is open (tap for all trips),
 * whether it is shared, and the way into trip settings.
 */
export function TripBar() {
  const { trip, me } = useTrip();
  const sync = useSync();
  const other = me === 'ezgi' ? people.erkin : people.ezgi;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: 8, gap: 8 }}>
      <Press
        haptic="light"
        onPress={() => router.push('/geziler')}
        accessibilityLabel={`${trip.name}. Tüm geziler`}
        style={{ flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Display size={24} numberOfLines={1} style={{ flexShrink: 1 }}>
          {trip.name}
        </Display>
        <Icon name="down" size={20} strokeWidth={2.6} />
      </Press>
      <View style={{ flex: 1 }} />
      {sync.available &&
        (sync.shared ? (
          <View accessibilityLabel={`${other.name} ile ortak`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="users" size={18} color={other.color} />
            <Label color={other.color}>ortak</Label>
          </View>
        ) : (
          <Press
            haptic="light"
            onPress={() => router.push('/gezi')}
            accessibilityLabel={`${other.name} ile paylaş`}
            style={{
              height: 36,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              borderRadius: radius.button,
              borderWidth: line.width,
              borderColor: other.color,
            }}>
            <Icon name="share" size={16} color={other.color} strokeWidth={2.4} />
            <Label color={other.color} style={{ fontSize: 13 }}>{`${other.name} ile paylaş`}</Label>
          </Press>
        ))}
      <Press
        haptic="light"
        onPress={() => router.push('/gezi')}
        accessibilityLabel="Gezi ayarları"
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="settings" size={24} strokeWidth={2.2} />
      </Press>
    </View>
  );
}
