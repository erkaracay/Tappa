import { useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { line, palette } from '@/theme/tokens';

type Props = {
  direction?: 'horizontal' | 'vertical';
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * A dashed rule drawn with SVG, because RN's dashed borders render
 * differently on iOS and Android and cannot be put on a single side.
 */
export function Dashed({ direction = 'horizontal', color = palette.ink, style }: Props) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const horizontal = direction === 'horizontal';
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[horizontal ? { height: line.width, alignSelf: 'stretch' } : { width: line.width, alignSelf: 'stretch' }, style]}>
      {size.w > 0 && size.h > 0 && (
        <Svg width={size.w} height={size.h}>
          <Line
            x1={horizontal ? 0 : line.width / 2}
            y1={horizontal ? line.width / 2 : 0}
            x2={horizontal ? size.w : line.width / 2}
            y2={horizontal ? line.width / 2 : size.h}
            stroke={color}
            strokeWidth={line.width}
            strokeDasharray="6 4"
          />
        </Svg>
      )}
    </View>
  );
}
