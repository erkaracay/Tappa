import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Limon } from '@/components/Decor';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { Perforation } from '@/components/Ticket';
import { useTrip } from '@/data/trip';
import { Body, Display, Hand } from '@/theme/Text';
import { palette, people, radius, space, type PersonId } from '@/theme/tokens';

/** First launch: whose phone is this? Sets the pen colour. */
export default function Who() {
  const { setMe } = useTrip();
  const pick = async (p: PersonId) => {
    await setMe(p);
    router.replace('/');
  };
  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg, paddingTop: 40, alignItems: 'flex-start' }}>
        <Limon size={56} />
        <Display size={60} style={{ lineHeight: 58, marginTop: 12 }} accessibilityRole="header">
          Bu telefon kimin?
        </Display>
        <Body style={{ marginTop: 8 }}>Notların ve çizgilerin senin renginde olacak.</Body>
      </View>
      <View style={{ marginTop: 28, gap: 16 }}>
        {(Object.keys(people) as PersonId[]).map((id) => (
          <Press key={id} onPress={() => pick(id)} haptic="medium" accessibilityLabel={people[id].name} style={{ marginHorizontal: space.lg }}>
            <View
              style={{
                backgroundColor: people[id].color,
                borderTopLeftRadius: radius.ticket,
                borderTopRightRadius: radius.ticket,
                paddingHorizontal: space.lg,
                paddingVertical: 14,
              }}>
              <Display size={44} color={palette.white}>
                {people[id].name}
              </Display>
            </View>
            <Perforation />
            <View
              style={{
                backgroundColor: palette.paper,
                borderBottomLeftRadius: radius.ticket,
                borderBottomRightRadius: radius.ticket,
                paddingHorizontal: space.lg,
                paddingVertical: 12,
              }}>
              <Hand color={people[id].color} size={17}>
                {id === 'erkin' ? 'lacivert kalem' : 'mercan kalem'}
              </Hand>
            </View>
          </Press>
        ))}
      </View>
      <View style={{ marginHorizontal: space.lg, marginTop: 28 }}>
        <Button label="Kodum var, geziye katıl" variant="dashed" display={false} height={48} onPress={() => router.push('/katil')} />
      </View>
    </Screen>
  );
}
