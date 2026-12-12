import { View } from 'react-native';

import { line, palette } from '@/theme/tokens';
import { Dashed } from './Dashed';

/**
 * The tear line across a ticket: a dashed rule with a half-circle notch
 * cut out on each side, in the ground colour.
 */
export function Perforation({ ground = palette.ground }: { ground?: string }) {
  const n = line.notch;
  return (
    <View style={{ height: 0, zIndex: 2 }} pointerEvents="none">
      <Dashed style={{ position: 'absolute', left: 0, right: 0, top: -line.width / 2 }} />
      <View style={{ position: 'absolute', left: -n / 2, top: -n / 2, width: n, height: n, borderRadius: n / 2, backgroundColor: ground }} />
      <View style={{ position: 'absolute', right: -n / 2, top: -n / 2, width: n, height: n, borderRadius: n / 2, backgroundColor: ground }} />
    </View>
  );
}
