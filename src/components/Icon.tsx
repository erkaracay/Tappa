import Svg, { Circle, Path } from 'react-native-svg';

import { palette } from '@/theme/tokens';

export type IconName = 'walk' | 'bus' | 'train' | 'ticket' | 'pin' | 'arrow' | 'back' | 'plus' | 'check';

const paths: Record<IconName, React.ReactNode> = {
  walk: (
    <>
      <Circle cx={13} cy={4} r={1.6} />
      <Path d="M9 21l2.5-6-2-2.5 1-5 3 2 3 1.5M10.5 7.5L7 9.5v3M13.5 15l1.5 6" />
    </>
  ),
  bus: <Path d="M5 16V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10M4 16h16v2H4zM5 11h14M8 18v2M16 18v2" />,
  train: <Path d="M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 14h.01M15 14h.01M8 21l2-4M16 21l-2-4" />,
  ticket: (
    <>
      <Path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
      <Path d="M14 6v12" strokeDasharray="2 2.5" />
    </>
  ),
  pin: (
    <>
      <Path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z" />
      <Circle cx={12} cy={11} r={2} />
    </>
  ),
  arrow: <Path d="M5 12h13M13 6l6 6-6 6" />,
  back: <Path d="M15 5l-7 7 7 7" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export function Icon({
  name,
  size = 20,
  color = palette.ink,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </Svg>
  );
}
