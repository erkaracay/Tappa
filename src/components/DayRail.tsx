import { ScrollView, View } from 'react-native';

import { Display, Label } from '@/theme/Text';
import { line, palette } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Press } from './Press';

export type RailDay = { key: string; day: number; weekday: string };

/** The day rail across the top: one ticket-stub cell per trip day. */
export function DayRail({ days, selected, onSelect }: { days: RailDay[]; selected: string; onSelect: (key: string) => void }) {
  return (
    <View style={{ borderTopWidth: line.width, borderBottomWidth: line.width, borderColor: palette.ink }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {days.map((d, i) => {
          const on = d.key === selected;
          return (
            <View key={d.key} style={{ flexDirection: 'row' }}>
              {i > 0 && <Dashed direction="vertical" />}
              <Press
                haptic="light"
                onPress={() => onSelect(d.key)}
                accessibilityLabel={`${d.day} ${d.weekday}`}
                accessibilityState={{ selected: on }}
                style={{
                  width: 60,
                  height: 56,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? palette.navy : palette.paper,
                }}>
                <Display size={26} color={on ? palette.white : palette.ink}>
                  {String(d.day)}
                </Display>
                <Label color={on ? palette.white : palette.ink} style={{ letterSpacing: 0.8 }}>
                  {d.weekday}
                </Label>
              </Press>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
