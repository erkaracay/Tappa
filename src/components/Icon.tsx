import Svg, { Circle, Path } from 'react-native-svg';

import { palette } from '@/theme/tokens';

export type IconName = 'walk' | 'bus' | 'train' | 'ticket' | 'pin' | 'arrow' | 'back' | 'plus' | 'check' | 'undo' | 'minus' | 'star' | 'trash' | 'settings' | 'pen' | 'plane' | 'fork' | 'bed' | 'file' | 'image' | 'down' | 'share' | 'users' | 'map' | 'locate';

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
  undo: <Path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  pen: <Path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 7l3 3" />,
  plane: <Path d="M10.5 13.5L4 11l1.5-1.5 7 .5 4-4a2 2 0 0 1 3 3l-4 4 .5 7L14.5 21 12 14.5l-3 3V20l-1.5 1-1-3.5L3 16.5 4 15h2.5z" />,
  fork: <Path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 3.5-3 7h3v11" />,
  bed: <Path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5a1.5 1.5 0 1 0 0-.01" />,
  file: <Path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6" />,
  image: <Path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5a1 1 0 1 0 0-.01" />,
  minus: <Path d="M5 12h14" />,
  down: <Path d="M6 9l6 6 6-6" />,
  share: <Path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8" />,
  users: (
    <>
      <Circle cx={9} cy={8} r={3} />
      <Circle cx={17} cy={9} r={2.4} />
      <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.2c3 .2 5.5 2.6 5.5 5.8" />
    </>
  ),
  // Folded paper map.
  map: <Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  locate: (
    <>
      <Circle cx={12} cy={12} r={6.5} />
      <Circle cx={12} cy={12} r={2} />
      <Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  star: <Path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z" />,
  trash: <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  // Sliders: reads as "settings" without looking like a sun.
  settings: <Path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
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
