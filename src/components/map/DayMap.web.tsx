import { useImperativeHandle, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { G, Line, Polyline, Rect } from 'react-native-svg';

import type { LatLng } from '@/lib/google';
import { line, mapColors, palette } from '@/theme/tokens';
import { PIN_BOX, StayPin, StopPin } from './Pins';
import type { DayMapProps } from './types';

/**
 * Web has no Google map here (the app runs on phones). This draws the same
 * pins and route lines on a plain sheet, so the screen can be checked in a
 * browser.
 */
export function DayMap({ stops, stay, lines, focusId, onPressStop, padding, ref }: DayMapProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useImperativeHandle(ref, () => ({ focus: () => {}, fit: () => {} }));

  const pts = [...lines.flatMap((l) => l.points), ...stops.map((s) => s.at), ...(stay ? [stay.at] : [])];
  const lat0 = pts.length ? pts.reduce((a, p) => a + p.lat, 0) / pts.length : 0;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = pts.map((p) => p.lng * k);
  const ys = pts.map((p) => -p.lat);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const box = { l: 48, r: size.w - 48, t: padding.top + PIN_BOX.h + 10, b: size.h - padding.bottom - 30 };
  const s = Math.min((box.r - box.l) / (maxX - minX || 1), (box.b - box.t) / (maxY - minY || 1));
  const ox = box.l + (box.r - box.l - (maxX - minX) * s) / 2;
  const oy = box.t + (box.b - box.t - (maxY - minY) * s) / 2;
  const at = (p: LatLng) => ({ x: ox + (p.lng * k - minX) * s, y: oy + (-p.lat - minY) * s });

  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: mapColors.land }}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 && pts.length > 0 && (
        <>
          <Svg width={size.w} height={size.h} style={{ position: 'absolute' }}>
            <Rect width={size.w} height={size.h} fill={mapColors.land} />
            {Array.from({ length: Math.ceil(size.w / 56) }, (_, i) => (
              <Line key={`v${i}`} x1={i * 56} y1={0} x2={i * 56} y2={size.h} stroke={mapColors.road} strokeWidth={3} />
            ))}
            {Array.from({ length: Math.ceil(size.h / 56) }, (_, i) => (
              <Line key={`h${i}`} x1={0} y1={i * 56} x2={size.w} y2={i * 56} stroke={mapColors.road} strokeWidth={3} />
            ))}
            {lines.map((l) => {
              const d = l.points.map((p) => at(p)).map((p) => `${p.x},${p.y}`).join(' ');
              return (
                <G key={l.key}>
                  {l.outline && <Polyline points={d} fill="none" stroke={palette.ink} strokeWidth={l.width + line.width * 2} strokeLinecap="round" strokeLinejoin="round" />}
                  <Polyline points={d} fill="none" stroke={l.color} strokeWidth={l.width} strokeDasharray={l.dashed ? '2 6' : undefined} strokeLinecap="round" strokeLinejoin="round" />
                </G>
              );
            })}
          </Svg>
          {stay && (
            <View pointerEvents="none" style={{ position: 'absolute', left: at(stay.at).x - PIN_BOX.w / 2, top: at(stay.at).y - PIN_BOX.h }}>
              <StayPin />
            </View>
          )}
          {[...stops]
            .sort((a, b) => Number(a.id === focusId) - Number(b.id === focusId))
            .map((st) => (
              <Pressable
                key={st.id}
                onPress={() => onPressStop(st.id)}
                accessibilityLabel={`${st.n}. durak, ${st.name}`}
                style={{ position: 'absolute', left: at(st.at).x - PIN_BOX.w / 2, top: at(st.at).y - PIN_BOX.h }}
              >
                <StopPin n={st.n} next={st.next} visitedBy={st.visitedBy} focused={st.id === focusId} />
              </Pressable>
            ))}
        </>
      )}
    </View>
  );
}
