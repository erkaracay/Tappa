import { View } from 'react-native';

import { Display, Hand } from '@/theme/Text';
import { palette, people, radius, space, type PersonId } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Press } from './Press';
import { Scribble } from './Scribble';

export type Note = { by: PersonId; text: string };

/**
 * One stop of the day as a tear-off coupon: time block, dashed rule, the
 * place, and handwritten notes in each writer's colour. Tapping the strike
 * button crosses the name out in the marker's colour.
 */
export function Coupon({
  time,
  name,
  notes = [],
  past,
  visitedBy,
  me,
  onToggleVisited,
  right,
}: {
  time: string;
  name: string;
  notes?: Note[];
  past?: boolean;
  visitedBy?: PersonId | null;
  me: PersonId;
  onToggleVisited?: () => void;
  right?: React.ReactNode;
}) {
  const done = !!visitedBy;
  const markColor = people[visitedBy ?? me].color;
  return (
    <View style={{ flexDirection: 'row', backgroundColor: palette.paper, borderRadius: radius.coupon + 1, minHeight: 78 }}>
      <View
        style={{
          width: 76,
          backgroundColor: past ? palette.navyFaded : palette.navy,
          borderTopLeftRadius: radius.coupon + 1,
          borderBottomLeftRadius: radius.coupon + 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Display color={palette.white} size={26}>
          {time}
        </Display>
      </View>
      <Dashed direction="vertical" />
      <Press
        haptic={done ? 'light' : 'none'}
        disabled={!onToggleVisited || !done}
        onPress={onToggleVisited}
        accessibilityLabel={done ? `${name}, gezildi. Geri almak için dokun.` : name}
        style={{ flex: 1, paddingHorizontal: space.md, paddingVertical: 10, justifyContent: 'center' }}>
        <Scribble done={done} color={markColor} seed={name}>
          <Display size={25}>{name}</Display>
        </Scribble>
        {notes.map((n, i) => (
          <Hand key={i} color={people[n.by].color} style={{ marginTop: 3 }}>
            {n.text}
          </Hand>
        ))}
      </Press>
      {!done && onToggleVisited ? (
        <Press
          haptic="medium"
          onPress={onToggleVisited}
          accessibilityLabel={`${name} gezildi olarak işaretle`}
          style={{
            alignSelf: 'center',
            marginRight: space.md,
            height: 46,
            paddingHorizontal: 12,
            borderWidth: 2,
            borderColor: people[me].color,
            borderRadius: radius.button,
            justifyContent: 'center',
          }}>
          <Display size={19} color={people[me].color} style={{ letterSpacing: 0.8 }}>
            Üstünü çiz
          </Display>
        </Press>
      ) : (
        right && <View style={{ alignSelf: 'center', marginRight: 14 }}>{right}</View>
      )}
    </View>
  );
}
