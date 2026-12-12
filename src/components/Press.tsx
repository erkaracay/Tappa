import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const APressable = Animated.createAnimatedComponent(Pressable);

/** Pressable that squishes a little and ticks the haptic engine. */
export function Press({
  style,
  haptic = 'light',
  onPress,
  children,
  ...rest
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'medium' | 'none';
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      accessibilityRole="button"
      {...rest}
      onPressIn={() => {
        s.set(withSpring(0.96, { damping: 18, stiffness: 420 }));
      }}
      onPressOut={() => {
        s.set(withSpring(1, { damping: 12, stiffness: 320 }));
      }}
      onPress={(e) => {
        if (haptic !== 'none' && Platform.OS !== 'web') {
          Haptics.impactAsync(haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
        }
        onPress?.(e);
      }}
      style={[style, anim]}>
      {children}
    </APressable>
  );
}
