import { View } from 'react-native';

import { Body, Display } from '@/theme/Text';
import { fonts, palette, radius } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';

type Variant = 'coral' | 'butter' | 'outline' | 'dashed';

const look: Record<Variant, { bg: string; fg: string; border?: string; dashed?: boolean }> = {
  coral: { bg: palette.coral, fg: palette.white },
  butter: { bg: palette.butter, fg: palette.ink },
  outline: { bg: 'transparent', fg: palette.coralDeep, border: palette.coralDeep },
  dashed: { bg: 'transparent', fg: palette.ink, border: palette.ink, dashed: true },
};

/**
 * Big ticket-type button. `display` uses the condensed ticket face for
 * loud actions (GİT, KOÇANI KOPAR); otherwise Barlow bold.
 */
export function Button({
  label,
  onPress,
  variant = 'coral',
  icon,
  iconAfter,
  display = true,
  height = 56,
  flex,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: IconName;
  iconAfter?: IconName;
  display?: boolean;
  height?: number;
  flex?: number;
  accessibilityLabel?: string;
}) {
  const l = look[variant];
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      haptic={variant === 'coral' || variant === 'butter' ? 'medium' : 'light'}
      style={{
        flex,
        height,
        borderRadius: variant === 'dashed' ? radius.ticket : radius.button,
        backgroundColor: l.bg,
        borderWidth: l.border ? 2 : 0,
        borderColor: l.border,
        borderStyle: l.dashed ? 'dashed' : 'solid',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 14,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon && <Icon name={icon} color={l.fg} size={display ? 22 : 20} strokeWidth={2.4} />}
        {display ? (
          <Display color={l.fg} size={height >= 56 ? 25 : 21} style={{ letterSpacing: 1 }}>
            {label}
          </Display>
        ) : (
          <Body color={l.fg} style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>
            {label}
          </Body>
        )}
        {iconAfter && <Icon name={iconAfter} color={l.fg} size={24} strokeWidth={2.8} />}
      </View>
    </Press>
  );
}
