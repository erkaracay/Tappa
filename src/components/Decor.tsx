import Svg, { Circle, Path } from 'react-native-svg';

import { palette } from '@/theme/tokens';

/** Little cut-out star sticker. */
export function Star({ size = 20, color = palette.coral, rotate = 0 }: { size?: number; color?: string; rotate?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: [{ rotate: `${rotate}deg` }] }}>
      <Path d="M12 1.5l3.1 6.9 7.4.8-5.5 5 1.6 7.3L12 17.8 5.4 21.5 7 14.2 1.5 9.2l7.4-.8z" fill={color} />
    </Svg>
  );
}

/** Limon, the Tappa mascot. */
export function Limon({ size = 40, happy, blink }: { size?: number; happy?: boolean; blink?: boolean }) {
  return (
    <Svg width={size} height={size * 1.1} viewBox="0 0 40 44" accessibilityLabel="Limon, Tappa maskotu">
      <Path d="M24 7q5-6 11-3-1 6-8 6z" fill={palette.olive} stroke={palette.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Path
        d="M6 24c0-9 7-15 15-15 3-1 5 0 6 2 6 3 8 9 6 15-1 8-8 13-16 12-2 1-5 0-6-2-4-3-5-7-5-12z"
        fill={palette.lemon}
        stroke={palette.ink}
        strokeWidth={1.5}
      />
      {happy ? (
        <>
          <Path d="M13 24q2-3 4 0M22 23q2-3 4 0" fill="none" stroke={palette.ink} strokeWidth={1.5} strokeLinecap="round" />
          <Path d="M15 27q5 6 10 0z" fill={palette.coral} stroke={palette.ink} strokeWidth={1.5} strokeLinejoin="round" />
        </>
      ) : blink ? (
        <>
          <Path d="M13.5 23h3M22.5 22h3" stroke={palette.ink} strokeWidth={1.5} strokeLinecap="round" />
          <Path d="M16 28q4 4 8 0" fill="none" stroke={palette.ink} strokeWidth={1.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Circle cx={15} cy={23} r={1.6} fill={palette.ink} />
          <Circle cx={24} cy={22} r={1.6} fill={palette.ink} />
          <Path d="M16 28q4 4 8 0" fill="none" stroke={palette.ink} strokeWidth={1.5} strokeLinecap="round" />
        </>
      )}
      <Path d="M12 38l-2 4M24 38l2 4" stroke={palette.ink} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}
