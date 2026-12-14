import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Limon } from '@/components/Decor';
import { Icon } from '@/components/Icon';
import { Display } from '@/theme/Text';
import { line, palette, people, type PersonId } from '@/theme/tokens';

/** Room around the pin body for Limon and the pointer, since map markers clip to their box. */
export const PIN_BOX = { w: 64, h: 70 };

/**
 * A stop on the map: a little numbered ticket with a pointer. The next stop
 * is butter yellow with Limon sitting on it; a visited one is struck through
 * in the colour of whoever crossed it out; the focused one is inked.
 */
export function StopPin({ n, next, visitedBy, focused }: { n: number; next: boolean; visitedBy: PersonId | null; focused: boolean }) {
  const size = focused ? 40 : 34;
  const bg = focused ? palette.ink : next ? palette.butter : palette.paper;
  const fg = focused ? palette.paper : visitedBy ? palette.inkSoft : palette.ink;
  return (
    <View style={{ width: PIN_BOX.w, height: PIN_BOX.h, alignItems: 'center', justifyContent: 'flex-end' }}>
      {next && !visitedBy && (
        <View style={{ position: 'absolute', top: focused ? 0 : 6, right: 4 }}>
          <Limon size={22} />
        </View>
      )}
      <View
        style={{
          minWidth: size,
          height: size,
          paddingHorizontal: 4,
          borderRadius: 6,
          borderWidth: line.width,
          borderColor: palette.ink,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Display size={focused ? 24 : 21} color={fg}>
          {String(n)}
        </Display>
        {visitedBy && (
          <Svg width={size} height={size} style={{ position: 'absolute' }} viewBox="0 0 34 34">
            <Path d="M5 22 Q14 15 29 11" stroke={people[visitedBy].color} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          </Svg>
        )}
      </View>
      <Pointer color={bg} />
    </View>
  );
}

/** Where the day starts: the stay, as a navy tag with a bed. */
export function StayPin() {
  return (
    <View style={{ width: PIN_BOX.w, height: PIN_BOX.h, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          borderWidth: line.width,
          borderColor: palette.ink,
          backgroundColor: palette.navy,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="bed" size={18} color={palette.white} />
      </View>
      <Pointer color={palette.navy} />
    </View>
  );
}

function Pointer({ color }: { color: string }) {
  return (
    <Svg width={14} height={9} viewBox="0 0 14 9" style={{ marginTop: -2 }}>
      <Path d="M1 0 L7 8 L13 0" fill={color} stroke={palette.ink} strokeWidth={line.width} strokeLinejoin="round" />
    </Svg>
  );
}
