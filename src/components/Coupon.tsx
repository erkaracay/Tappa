import { View } from 'react-native';

import { Display, Hand } from '@/theme/Text';
import { palette, people, radius, space, type PersonId } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Icon } from './Icon';
import { Press } from './Press';
import { Scribble } from './Scribble';

export type Note = { by: PersonId; text: string };

/**
 * One place as a tear-off coupon: time block, dashed rule, the name, and
 * handwritten notes in each writer's colour. "Çiz" crosses the name
 * out in the marker's colour; the small arrow undoes it.
 */
export function Coupon({
  time,
  stub,
  name,
  notes = [],
  visitedBy,
  me,
  onPress,
  onToggleVisited,
  right,
  dim,
}: {
  time?: string | null;
  /** Text for the left block when there is no time, e.g. the city. */
  stub?: string;
  name: string;
  notes?: Note[];
  visitedBy?: PersonId | null;
  me: PersonId;
  onPress?: () => void;
  onToggleVisited?: () => void;
  right?: React.ReactNode;
  dim?: boolean;
}) {
  const done = !!visitedBy;
  const markColor = people[visitedBy ?? me].color;
  return (
    <View style={{ flexDirection: 'row', backgroundColor: palette.paper, borderRadius: radius.coupon + 1, minHeight: 78 }}>
      <View
        style={{
          width: 76,
          backgroundColor: done || dim ? palette.navyFaded : palette.navy,
          borderTopLeftRadius: radius.coupon + 1,
          borderBottomLeftRadius: radius.coupon + 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 4,
        }}>
        {time ? (
          <Display color={palette.white} size={26}>
            {time}
          </Display>
        ) : (
          <Display color={palette.white} size={17} style={{ letterSpacing: 0.8, textAlign: 'center' }}>
            {stub ?? 'Serbest'}
          </Display>
        )}
      </View>
      <Dashed direction="vertical" />
      <Press
        haptic="none"
        disabled={!onPress}
        onPress={onPress}
        accessibilityLabel={`${name}${done ? ', gezildi' : ''}. Düzenlemek için dokun.`}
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
      {onToggleVisited && !done ? (
        <Press
          haptic="medium"
          onPress={onToggleVisited}
          accessibilityLabel={`${name} gezildi olarak işaretle`}
          style={{
            alignSelf: 'center',
            marginRight: space.md,
            height: 46,
            paddingHorizontal: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            borderWidth: 2,
            borderColor: people[me].color,
            borderRadius: radius.button,
            justifyContent: 'center',
          }}>
          <Icon name="pen" size={18} color={people[me].color} strokeWidth={2.4} />
          <Display size={19} color={people[me].color} style={{ letterSpacing: 0.8 }}>
            Çiz
          </Display>
        </Press>
      ) : onToggleVisited && done ? (
        <Press
          onPress={onToggleVisited}
          accessibilityLabel={`${name} işaretini geri al`}
          style={{ alignSelf: 'center', width: 44, height: 44, marginRight: 6, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="undo" size={20} color={palette.inkSoft} />
        </Press>
      ) : (
        right && <View style={{ alignSelf: 'center', marginRight: 14 }}>{right}</View>
      )}
    </View>
  );
}
