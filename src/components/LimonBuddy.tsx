import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, Easing } from 'react-native-reanimated';

import { Hand } from '@/theme/Text';
import { line, palette, radius } from '@/theme/tokens';
import { Limon, Star } from './Decor';

const LINES = [
  'ciao!',
  'bir gelato?',
  'acıktım galiba',
  'andiamo!',
  'biletler cepte mi?',
  'su içtin mi?',
  'pizza mı makarna mı',
  'bugün çok yürüdük',
  'dolce vita',
  'bana da kahve',
  'gıdıklanıyorum',
  'sağa mı sola mı',
];

const buzz = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS !== 'web') Haptics.impactAsync(style);
};

/**
 * Limon on Bugün. Blinks now and then; a tap makes it hop, squint happily,
 * pop two stars and say something. Five quick taps and it does a flip.
 */
export function LimonBuddy({ size = 40, color = palette.navy }: { size?: number; color?: string }) {
  const [happy, setHappy] = useState(false);
  const [blink, setBlink] = useState(false);
  const [says, setSays] = useState<string | null>(null);
  const taps = useRef<number[]>([]);
  const last = useRef(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const y = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const rot = useSharedValue(0);
  const pop = useSharedValue(0);
  const bubble = useSharedValue(0);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // Idle blink every few seconds.
  useEffect(() => {
    const id = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 140);
    }, 4200);
    const t = timers.current;
    return () => {
      clearInterval(id);
      t.forEach(clearTimeout);
    };
  }, []);

  const tap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    const flip = taps.current.length >= 5;
    if (flip) taps.current = [];

    // Squash, hop, land.
    sx.set(withSequence(withTiming(1.18, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 260 })));
    sy.set(withSequence(withTiming(0.82, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 260 })));
    y.set(withSequence(withTiming(0, { duration: 70 }), withTiming(flip ? -34 : -16, { duration: 160, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 8 })));
    rot.set(
      flip
        ? withSequence(withTiming(360, { duration: 520, easing: Easing.inOut(Easing.cubic) }), withTiming(0, { duration: 0 }))
        : withSequence(withTiming(-12, { duration: 90 }), withTiming(10, { duration: 110 }), withSpring(0, { damping: 5 })),
    );
    pop.set(0);
    pop.set(withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));

    buzz(flip ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light);
    if (flip) later(() => buzz(Haptics.ImpactFeedbackStyle.Medium), 480);

    let i = Math.floor(Math.random() * LINES.length);
    if (i === last.current) i = (i + 1) % LINES.length;
    last.current = i;
    setSays(flip ? 'wheee!' : LINES[i]);
    setHappy(true);
    bubble.set(withSequence(withSpring(1, { damping: 9, stiffness: 220 }), withTiming(1, { duration: 1400 }), withTiming(0, { duration: 180 })));
    timers.current.forEach(clearTimeout);
    timers.current = [];
    later(() => setHappy(false), 900);
    later(() => setSays(null), 1800);
  };

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }, { rotate: `${rot.get()}deg` }, { scaleX: sx.get() }, { scaleY: sy.get() }],
  }));
  const starA = useAnimatedStyle(() => ({
    opacity: pop.get() < 0.05 || pop.get() > 0.98 ? 0 : 1 - pop.get() * 0.6,
    transform: [{ translateX: -22 * pop.get() }, { translateY: -26 * pop.get() }, { scale: 0.4 + pop.get() }, { rotate: `${pop.get() * -90}deg` }],
  }));
  const starB = useAnimatedStyle(() => ({
    opacity: pop.get() < 0.05 || pop.get() > 0.98 ? 0 : 1 - pop.get() * 0.6,
    transform: [{ translateX: 20 * pop.get() }, { translateY: -30 * pop.get() }, { scale: 0.3 + pop.get() * 0.8 }, { rotate: `${pop.get() * 120}deg` }],
  }));
  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubble.get(),
    transform: [{ scale: 0.6 + 0.4 * bubble.get() }, { translateY: 6 * (1 - bubble.get()) }],
  }));

  return (
    <View style={{ width: size, height: size * 1.1 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size * 0.3, top: size * 0.3 }, starA]}>
        <Star size={14} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size * 0.45, top: size * 0.25 }, starB]}>
        <Star size={11} color={palette.navy} />
      </Animated.View>
      <Pressable onPress={tap} accessibilityRole="button" accessibilityLabel="Limon" hitSlop={10}>
        <Animated.View style={[{ transformOrigin: 'bottom' }, body]}>
          <Limon size={size} happy={happy} blink={blink && !happy} />
        </Animated.View>
      </Pressable>
      {says && (
        // A wide, invisible box anchored to the right: the bubble inside sizes to its text.
        // Without it the absolute bubble is squeezed to Limon's width on iOS and the text truncates.
        <View pointerEvents="none" style={{ position: 'absolute', right: size * 0.6, bottom: size * 0.95, width: 240, alignItems: 'flex-end' }}>
          <Animated.View
            style={[
              {
                backgroundColor: palette.paper,
                borderWidth: line.width,
                borderColor: palette.ink,
                borderRadius: radius.ticket * 2,
                paddingHorizontal: 10,
                paddingVertical: 4,
                transformOrigin: 'bottom right',
              },
              bubbleStyle,
            ]}>
            <Hand color={color} size={15}>
              {says}
            </Hand>
          </Animated.View>
        </View>
      )}
    </View>
  );
}
