import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Polygon } from 'react-native-svg';

import { palette, radius, space } from '@/theme/tokens';
import { Perforation } from './Perforation';

const TEAR_AT = 56;

function buzz(kind: 'tick' | 'tear') {
  if (Platform.OS === 'web') return;
  if (kind === 'tear') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.selectionAsync();
}

/** Ragged paper edge left where the stub tore off. */
function RaggedEdge({ width, color }: { width: number; color: string }) {
  const teeth = Math.max(8, Math.round(width / 12));
  const step = width / teeth;
  const pts: string[] = [`0,6`];
  for (let i = 0; i <= teeth; i++) pts.push(`${(i * step).toFixed(1)},${i % 2 ? 0 : 6}`);
  pts.push(`${width},8`, `0,8`);
  return (
    <Svg width={width} height={8} style={{ position: 'absolute', top: -6, left: 0 }} pointerEvents="none">
      <Polygon points={pts.join(' ')} fill={color} />
    </Svg>
  );
}

/**
 * The bottom stub of a ticket. Pull it down (or call `torn`) and it tears off
 * along the perforation, drops a little and tilts, with a haptic snap.
 */
export function TearStub({
  torn,
  onTear,
  children,
  ground = palette.ground,
}: {
  torn: boolean;
  onTear?: () => void;
  children: React.ReactNode;
  ground?: string;
}) {
  const y = useSharedValue(torn ? 22 : 0);
  const rot = useSharedValue(torn ? -3 : 0);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    y.set(withSpring(torn ? 22 : 0, { damping: 11, stiffness: 180 }));
    rot.set(withSpring(torn ? -3 : 0, { damping: 11, stiffness: 180 }));
  }, [torn, y, rot]);

  const pan = Gesture.Pan()
    .enabled(!torn)
    .activeOffsetY(6)
    .onUpdate((e) => {
      const d = Math.max(0, e.translationY);
      // Paper resists, then gives.
      y.set(d < TEAR_AT ? d * 0.45 : TEAR_AT * 0.45 + (d - TEAR_AT) * 0.8);
      rot.set(-Math.min(6, d / 14));
    })
    .onEnd((e) => {
      if (e.translationY > TEAR_AT) {
        if (onTear) scheduleOnRN(onTear);
        scheduleOnRN(buzz, 'tear');
      } else {
        y.set(withSpring(0, { damping: 14, stiffness: 260 }));
        rot.set(withTiming(0, { duration: 180 }));
      }
    });

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }],
  }));

  return (
    <View>
      {!torn && <Perforation ground={ground} />}
      <GestureDetector gesture={pan}>
        <Animated.View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={[
            {
              backgroundColor: palette.paper,
              borderBottomLeftRadius: radius.ticket,
              borderBottomRightRadius: radius.ticket,
              paddingHorizontal: space.lg,
              paddingTop: space.md + (torn ? 4 : 0),
              paddingBottom: space.md + 2,
              transformOrigin: 'left top',
            },
            anim,
          ]}>
          {torn && width > 0 && <RaggedEdge width={width} color={palette.paper} />}
          {children}
        </Animated.View>
      </GestureDetector>
      {torn && width > 0 && (
        // The ticket body keeps a ragged edge too.
        <View style={{ position: 'absolute', top: 0, left: 0, transform: [{ scaleY: -1 }] }} pointerEvents="none">
          <RaggedEdge width={width} color={palette.paper} />
        </View>
      )}
    </View>
  );
}
