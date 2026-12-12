import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Display } from '@/theme/Text';
import { line, palette, radius, space } from '@/theme/tokens';
import { Dashed } from './Dashed';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';

type Item = { label: string; icon: IconName; onPress: () => void };

/**
 * The paper drawer at the bottom of the screen. Not a tab bar: two big
 * pulls (Biletler, Yerler) that slide sheets up over the day.
 */
export function Drawer({ items }: { items: Item[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        bottom: 0,
        paddingBottom: Math.max(insets.bottom, 10),
        flexDirection: 'row',
        backgroundColor: palette.paper,
        borderTopLeftRadius: radius.ticket,
        borderTopRightRadius: radius.ticket,
        borderTopWidth: line.width,
        borderColor: palette.ink,
      }}>
      {items.map((it, i) => (
        <View key={it.label} style={{ flex: 1, flexDirection: 'row' }}>
          {i > 0 && <Dashed direction="vertical" />}
          <Press
            onPress={it.onPress}
            accessibilityLabel={it.label}
            style={{ flex: 1, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name={it.icon} size={22} />
            <Display size={22} style={{ letterSpacing: 1 }}>
              {it.label}
            </Display>
          </Press>
        </View>
      ))}
    </View>
  );
}
