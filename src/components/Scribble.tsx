import { useEffect, useMemo, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const APath = Animated.createAnimatedComponent(Path);

/** Small deterministic PRNG so a place always gets the same scribble. */
function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Two marker passes over the text: left to right slightly above the middle,
 * then back slightly below, with a little wobble. Built from straight
 * segments so its length is exact for the draw-on animation.
 */
function buildStroke(w: number, h: number, seed: string) {
  const r = rng(hash(seed));
  const pts: [number, number][] = [];
  const mid = h * 0.55;
  const steps = Math.max(6, Math.round(w / 18));
  const pad = 2;
  for (let i = 0; i <= steps; i++) {
    const x = pad + ((w - pad * 2) * i) / steps;
    pts.push([x, mid - h * 0.08 + (r() - 0.5) * h * 0.12 - (i / steps) * h * 0.06]);
  }
  for (let i = steps; i >= 0; i--) {
    const x = pad + ((w - pad * 2) * i) / steps + (r() - 0.5) * 4;
    pts.push([x, mid + h * 0.1 + (r() - 0.5) * h * 0.12]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    d += ` L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return { d, len };
}

/**
 * "Gezildi" mark: a felt-tip strike drawn over the place name in the colour
 * of whoever marked it (coral Ezgi, navy Erkin). Animates in left to right.
 */
export function Scribble({
  done,
  color,
  seed,
  children,
  style,
  animate = true,
}: {
  done: boolean;
  color: string;
  seed: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  animate?: boolean;
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stroke = useMemo(() => (box.w ? buildStroke(box.w, box.h, seed) : null), [box.w, box.h, seed]);
  const progress = useSharedValue(done ? 1 : 0);

  useEffect(() => {
    progress.set(
      animate
        ? withTiming(done ? 1 : 0, { duration: done ? 520 : 220, easing: Easing.out(Easing.cubic) })
        : done
          ? 1
          : 0,
    );
  }, [done, animate, progress]);

  const len = stroke?.len ?? 1;
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: len * (1 - progress.value),
    // Round caps would leave a dot at the start while undrawn.
    strokeOpacity: progress.value > 0.01 ? 0.88 : 0,
  }));

  return (
    <View style={[{ alignSelf: 'flex-start' }, style]} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {children}
      {stroke && (
        <Svg pointerEvents="none" width={box.w} height={box.h} style={{ position: 'absolute', left: 0, top: 0 }}>
          <APath
            d={stroke.d}
            stroke={color}
            strokeWidth={Math.max(3.5, box.h * 0.16)}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={`${len} ${len}`}
            animatedProps={animatedProps}
          />
        </Svg>
      )}
    </View>
  );
}
