import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Display } from '@/theme/Text';
import { palette, radius, space } from '@/theme/tokens';
import { Perforation } from './Perforation';

/** Outer wrapper: a ticket is a stack of header, body, perforation, stub. */
export function Ticket({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ marginHorizontal: space.lg }, style]}>{children}</View>;
}

/** Coloured band at the top of a ticket, with a title and a right label. */
export function TicketHeader({
  title,
  right,
  bg = palette.navy,
  fg = palette.white,
  height = 36,
}: {
  title: string;
  right?: string;
  bg?: string;
  fg?: string;
  height?: number;
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        height,
        borderTopLeftRadius: radius.ticket,
        borderTopRightRadius: radius.ticket,
        paddingHorizontal: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Display color={fg} size={18} style={{ letterSpacing: 1 }} accessibilityRole="header">
        {title}
      </Display>
      {right ? (
        <Display color={fg} size={18} style={{ letterSpacing: 1 }}>
          {right}
        </Display>
      ) : null}
    </View>
  );
}

/** Paper body of a ticket. */
export function TicketBody({
  children,
  roundTop,
  roundBottom,
  style,
}: {
  children: React.ReactNode;
  roundTop?: boolean;
  roundBottom?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: palette.paper,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          borderTopLeftRadius: roundTop ? radius.ticket : 0,
          borderTopRightRadius: roundTop ? radius.ticket : 0,
          borderBottomLeftRadius: roundBottom ? radius.ticket : 0,
          borderBottomRightRadius: roundBottom ? radius.ticket : 0,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export { Perforation };
