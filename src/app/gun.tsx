import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { useStore } from '@/data/store';
import { Body, Display } from '@/theme/Text';
import { fonts, palette, people, radius, space, type PersonId } from '@/theme/tokens';

/** Day plan: every stop as a coupon, crossed out in the marker's colour. */
export default function DayPlan() {
  const { stops, me, setMe, toggleVisited } = useStore();
  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        <Press
          onPress={() => router.back()}
          accessibilityLabel="Bugün'e dön"
          style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -6, alignSelf: 'flex-start' }}>
          <Icon name="back" size={22} />
          <Body style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>Bugün</Body>
        </Press>
        <Display size={50} style={{ lineHeight: 50 }} accessibilityRole="header">
          Roma, 2. gün
        </Display>
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Body size={14} style={{ fontFamily: fonts.bodyBold }}>
            Kalem kimde:
          </Body>
          {(Object.keys(people) as PersonId[]).map((p) => (
            <Pen key={p} id={p} on={me === p} onPress={() => setMe(p)} />
          ))}
        </View>
      </View>
      <View style={{ marginHorizontal: space.lg, marginTop: space.lg, gap: 10 }}>
        {stops.map((s) => (
          <Coupon
            key={s.id}
            time={s.time}
            name={s.name}
            notes={s.notes}
            past={!!s.visitedBy}
            visitedBy={s.visitedBy}
            me={me}
            onToggleVisited={() => toggleVisited(s.id)}
          />
        ))}
        <Button label="Yeni kupon, yer ekle" icon="plus" variant="dashed" height={56} onPress={() => {}} />
      </View>
    </Screen>
  );
}

function Pen({ id, on, onPress }: { id: PersonId; on: boolean; onPress: () => void }) {
  const p = people[id];
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={`${p.name} kalemi`}
      accessibilityState={{ selected: on }}
      style={{
        height: 36,
        paddingHorizontal: 12,
        borderRadius: radius.button,
        borderWidth: 2,
        borderColor: p.color,
        backgroundColor: on ? p.color : 'transparent',
        justifyContent: 'center',
      }}>
      <Body size={14} color={on ? palette.white : p.color} style={{ fontFamily: fonts.bodyBold }}>
        {p.name}
      </Body>
    </Press>
  );
}
