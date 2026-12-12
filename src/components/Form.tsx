import { router } from 'expo-router';
import { TextInput, View, type TextInputProps } from 'react-native';

import { Body, Display, Label } from '@/theme/Text';
import { fonts, line, palette, radius, space } from '@/theme/tokens';
import { Icon } from './Icon';
import { Press } from './Press';

/** Back link row used at the top of pushed screens. */
export function BackLink({ label = 'Geri' }: { label?: string }) {
  return (
    <Press
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityLabel={label}
      style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -6, alignSelf: 'flex-start' }}>
      <Icon name="back" size={22} />
      <Body style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>{label}</Body>
    </Press>
  );
}

/** Labelled field on paper. `hand` writes in the handwriting face, in `color`. */
export function Field({
  label,
  hand,
  color = palette.ink,
  big,
  ...rest
}: TextInputProps & { label: string; hand?: boolean; color?: string; big?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Label>{label}</Label>
      <TextInput
        placeholderTextColor={palette.navyFaded}
        {...rest}
        style={{
          minHeight: big ? 56 : 48,
          backgroundColor: palette.paper,
          borderWidth: line.width,
          borderColor: palette.ink,
          borderRadius: radius.button,
          paddingHorizontal: space.md,
          paddingVertical: 8,
          color,
          fontFamily: hand ? fonts.hand : big ? fonts.display : fonts.bodySemi,
          fontSize: big ? 28 : hand ? 16 : 17,
          textTransform: big ? 'uppercase' : 'none',
        }}
      />
    </View>
  );
}

/** Selectable pill. */
export function Chip({
  label,
  on,
  onPress,
  color = palette.navy,
  small,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  color?: string;
  small?: string;
}) {
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={small ? `${label} ${small}` : label}
      accessibilityState={{ selected: on }}
      style={{
        minHeight: 44,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: radius.button,
        borderWidth: line.width,
        borderColor: on ? color : palette.ink,
        backgroundColor: on ? color : palette.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Display size={19} color={on ? palette.white : palette.ink} style={{ letterSpacing: 0.6 }}>
        {label}
      </Display>
      {small ? (
        <Label color={on ? palette.white : palette.inkSoft} style={{ fontSize: 11, lineHeight: 14 }}>
          {small}
        </Label>
      ) : null}
    </Press>
  );
}

/** Round −/+ stepper button. */
export function StepButton({ icon, onPress, label, disabled }: { icon: 'minus' | 'plus' | 'trash'; onPress: () => void; label: string; disabled?: boolean }) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: line.width,
        borderColor: palette.ink,
        backgroundColor: palette.paper,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : 1,
      }}>
      <Icon name={icon} size={20} strokeWidth={2.6} />
    </Press>
  );
}
