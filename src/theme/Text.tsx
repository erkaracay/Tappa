import { Text, type TextProps, type TextStyle } from 'react-native';

import { upperTr } from '@/lib/text';
import { fonts, palette } from './tokens';

type Props = TextProps & { color?: string; size?: number };

function make(base: TextStyle, transform?: (s: string) => string) {
  return function T({ style, color, size, children, ...rest }: Props) {
    const content =
      transform && typeof children === 'string' ? transform(children) : children;
    return (
      <Text
        {...rest}
        style={[
          base,
          color ? { color } : null,
          size ? { fontSize: size, lineHeight: Math.round(size * (base.lineHeight! / base.fontSize!)) } : null,
          style,
        ]}>
        {content}
      </Text>
    );
  };
}

/** Big condensed ticket type. Uppercases Turkish correctly. */
export const Display = make(
  { fontFamily: fonts.display, fontSize: 27, lineHeight: 33, color: palette.ink, letterSpacing: 0.3 },
  upperTr,
);

/** Body copy. */
export const Body = make({
  fontFamily: fonts.bodySemi,
  fontSize: 15,
  lineHeight: 20,
  color: palette.ink,
  fontVariant: ['tabular-nums'],
});

/** Small bold labels on paper. */
export const Label = make({
  fontFamily: fonts.bodyBold,
  fontSize: 12,
  lineHeight: 16,
  color: palette.inkSoft,
  letterSpacing: 0.4,
});

/** Handwritten note. Pass the writer's colour. */
export const Hand = make({ fontFamily: fonts.hand, fontSize: 14, lineHeight: 19, color: palette.ink });
