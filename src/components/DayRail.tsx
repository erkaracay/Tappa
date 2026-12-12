import { useEffect, useRef } from 'react';
import { ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { Display, Label } from '@/theme/Text';
import { line, palette } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Icon } from './Icon';
import { Press } from './Press';

export type RailDay = { key: string; big: string; small: string };

/** The day rail across the top: one ticket-stub cell per trip day. */
const CELL = 60;
const GAP = line.width;

export function DayRail({
  days,
  selected,
  onSelect,
  onEdit,
}: {
  days: RailDay[];
  selected: string;
  onSelect: (key: string) => void;
  /** Adds a last cell to change days and cities. */
  onEdit?: () => void;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const { width } = useWindowDimensions();
  const index = days.findIndex((d) => d.key === selected);
  const first = useRef(true);

  // Keep the chosen day in view, roughly centred.
  useEffect(() => {
    if (index < 0) return;
    const x = Math.max(0, index * (CELL + GAP) - (width - CELL) / 2);
    const animated = !first.current;
    first.current = false;
    const t = setTimeout(() => ref.current?.scrollTo({ x, animated }), 0);
    return () => clearTimeout(t);
  }, [index, width]);

  return (
    <View style={{ borderTopWidth: line.width, borderBottomWidth: line.width, borderColor: palette.ink }}>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false}>
        {days.map((d, i) => {
          const on = d.key === selected;
          return (
            <View key={d.key} style={{ flexDirection: 'row' }}>
              {i > 0 && <Dashed direction="vertical" />}
              <Press
                haptic="light"
                onPress={() => onSelect(d.key)}
                accessibilityLabel={`${d.big} ${d.small}`}
                accessibilityState={{ selected: on }}
                style={{
                  width: CELL,
                  height: 56,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? palette.navy : palette.paper,
                }}>
                <Display size={26} color={on ? palette.white : palette.ink}>
                  {d.big}
                </Display>
                <Label color={on ? palette.white : palette.ink} style={{ letterSpacing: 0.8 }}>
                  {d.small}
                </Label>
              </Press>
            </View>
          );
        })}
        {onEdit && (
          <View style={{ flexDirection: 'row' }}>
            <Dashed direction="vertical" />
            <Press
              haptic="light"
              onPress={onEdit}
              accessibilityLabel="Günleri ve şehirleri düzenle"
              style={{ width: CELL + 16, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.ground, gap: 2 }}>
              <Icon name="plus" size={20} strokeWidth={2.6} />
              <Label color={palette.ink} style={{ letterSpacing: 0.8 }}>
                DÜZENLE
              </Label>
            </Press>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
