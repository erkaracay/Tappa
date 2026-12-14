import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { TransitLeg } from '@/lib/google';
import { Display, Label } from '@/theme/Text';
import { fonts, palette } from '@/theme/tokens';
import { Limon } from './Decor';

type Ride = Extract<TransitLeg, { mode: 'transit' }>;

const TOP = 24; // label row above the strip
const H = 30; // strip drawing
const MID = 15; // strip centre line inside the drawing
const LIMON = 18;
/** Limon's feet rest on the strip's centre line while it rides. */
const RIDE_TOP = 8 + TOP + MID + 4 - LIMON * 1.1;
/** How far up it hops to perch above the pin, on the label row. */
const PERCH = 8 + TOP - LIMON * 1.1 + 3 - RIDE_TOP;

/**
 * Width of each leg: a base so short legs stay readable, plus a share of the
 * rest in proportion to minutes. So you see at a glance how much is walking.
 */
export function legWidths(legs: TransitLeg[], total: number): number[] {
  let walk = 36;
  let ride = 80;
  const baseSum = legs.reduce((a, l) => a + (l.mode === 'walk' ? walk : ride), 0);
  if (baseSum > total * 0.85) {
    const k = (total * 0.85) / baseSum;
    walk *= k;
    ride *= k;
  }
  const base = legs.map((l) => (l.mode === 'walk' ? walk : ride));
  const rest = total - base.reduce((a, b) => a + b, 0);
  const mins = legs.reduce((a, l) => a + l.minutes, 0) || 1;
  return legs.map((l, i) => base[i] + (rest * l.minutes) / mins);
}

/** Bead positions between the boarding and alighting rings. Dense lines keep two at each end and a break mark. */
function beads(a: number, b: number, stops: number) {
  const n = stops - 1;
  if (n <= 0) return { xs: [] as number[], brk: null as number | null };
  const pitch = (b - a) / stops;
  if (pitch >= 6) return { xs: Array.from({ length: n }, (_, i) => a + pitch * (i + 1)), brk: null };
  const p = 7;
  return { xs: [a + p, a + 2 * p, b - 2 * p, b - p], brk: (a + b) / 2 };
}

function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Line colours from Google; navy with white text when it has none. */
export function lineColors(l: Ride) {
  const bg = l.color ?? palette.navy;
  const fg = l.textColor ?? (lum(bg) > 0.45 ? palette.ink : palette.white);
  return { bg, fg, light: lum(bg) > 0.75 };
}

/** A footprint, toe along +x before rotation. */
function Foot({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(1.25)`}>
      <Ellipse cx={1.9} cy={0} rx={3.3} ry={2.2} fill={palette.ink} />
      <Ellipse cx={-3.5} cy={0} rx={1.6} ry={1.5} fill={palette.ink} />
    </G>
  );
}

function Walk({ w, first, last }: { w: number; first: boolean; last: boolean }) {
  const a = first ? 12 : 1;
  const b = last ? w - 13 : w - 1;
  const n = Math.max(2, Math.round((b - a) / 15.6));
  const step = (b - a) / n;
  return (
    <>
      {first && <Circle cx={6} cy={MID} r={4.5} fill={palette.ink} />}
      {Array.from({ length: n }, (_, i) => {
        const up = i % 2 === 0;
        return <Foot key={i} x={a + step * (i + 0.5)} y={MID + (up ? -5.2 : 5.2)} rot={up ? -12 : 12} />;
      })}
      {last && <Pin x={w - 7} y={MID + 9} />}
    </>
  );
}

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Path d={`M${x} ${y}c-4.2-5.4-6.3-8.6-6.3-11.4a6.3 6.3 0 0 1 12.6 0c0 2.8-2.1 6-6.3 11.4z`} fill={palette.coral} />
      <Circle cx={x} cy={y - 11.2} r={2.2} fill={palette.paper} />
    </>
  );
}

function RideBar({ w, leg, last }: { w: number; leg: Ride; last: boolean }) {
  const { bg, light } = lineColors(leg);
  const a = 8;
  const b = w - 8;
  const bd = beads(a, b, leg.stops);
  const r = (b - a) / Math.max(1, leg.stops) < 9 ? 1.7 : 2.3;
  return (
    <>
      <Rect x={a} y={MID - 6} width={b - a} height={12} rx={6} fill={bg} stroke={light ? palette.ink : undefined} strokeWidth={light ? 1.5 : 0} />
      {bd.xs.map((bx, i) => (
        <Circle key={i} cx={bx} cy={MID} r={r} fill={light ? palette.ink : palette.paper} />
      ))}
      {bd.brk != null && (
        <Path d={`M${bd.brk - 5} ${MID + 9}l4-18M${bd.brk + 1} ${MID + 9}l4-18`} stroke={palette.paper} strokeWidth={2.5} />
      )}
      {[a, b].map((ex) => (
        <Circle key={ex} cx={ex} cy={MID} r={6} fill={palette.paper} stroke={palette.ink} strokeWidth={2} />
      ))}
      {last && <Pin x={w - 1} y={MID - 8} />}
    </>
  );
}

function LineBadge({ leg }: { leg: Ride }) {
  const { bg, fg, light } = lineColors(leg);
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 3,
        paddingHorizontal: 5,
        minWidth: 20,
        alignItems: 'center',
        borderWidth: light ? 1.5 : 0,
        borderColor: palette.ink,
      }}>
      <Label color={fg} style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18 }} numberOfLines={1}>
        {leg.line || leg.vehicle || 'Hat'}
      </Label>
    </View>
  );
}

const buzz = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/**
 * The route as a printed strip: footprints for walking, a bar in the line's
 * own colour for each ride with a bead per stop. Leg width follows minutes.
 * Limon rides along it once when it appears; tap the strip to send it again.
 */
export function RouteStrip({ legs, label }: { legs: TransitLeg[]; label: string }) {
  const [w, setW] = useState(0);
  const widths = useMemo(() => (w ? legWidths(legs, w) : []), [legs, w]);
  const reduce = useReducedMotion();
  const [happy, setHappy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Where Limon lands: the start dot, the middle of each leg, then the pin.
  const stops = useMemo(() => {
    if (!widths.length) return [];
    const xs = [6];
    let x = 0;
    widths.forEach((ww) => {
      xs.push(x + ww / 2);
      x += ww;
    });
    xs.push(x - 7);
    return xs;
  }, [widths]);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sq = useSharedValue(1);

  const tour = useCallback(
    (delay: number) => {
      if (!stops.length) return;
      const end = stops[stops.length - 1];
      if (reduce) {
        tx.set(end);
        ty.set(PERCH);
        return;
      }
      tx.set(stops[0]);
      ty.set(0);
      const hop = 240;
      const ease = Easing.inOut(Easing.quad);
      const moves = stops.slice(1).map((x) => withTiming(x, { duration: hop, easing: ease }));
      // Rides along the strip, then hops up to sit on the label row above the pin.
      const ups = stops.slice(1).flatMap((_, i) => [
        withTiming(-12 + (i === stops.length - 2 ? PERCH : 0), { duration: hop / 2, easing: Easing.out(Easing.quad) }),
        withTiming(i === stops.length - 2 ? PERCH : 0, { duration: hop / 2, easing: Easing.in(Easing.quad) }),
      ]);
      tx.set(withDelay(delay, withSequence(...moves)));
      ty.set(withDelay(delay, withSequence(...ups)));
      sq.set(
        withDelay(
          delay + hop * (stops.length - 1),
          withSequence(withTiming(0.8, { duration: 70 }), withTiming(1, { duration: 160, easing: Easing.out(Easing.back(3)) })),
        ),
      );
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        buzz();
        setHappy(true);
        timer.current = setTimeout(() => setHappy(false), 1200);
      }, delay + hop * (stops.length - 1));
    },
    [stops, reduce, tx, ty, sq],
  );

  const key = stops.map((s) => s.toFixed(0)).join(',');
  useEffect(() => {
    tour(450);
    // Only when the route or its width changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const limonStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() - LIMON / 2 }, { translateY: ty.get() }, { scaleY: sq.get() }, { scaleX: 2 - sq.get() }],
  }));

  return (
    <Pressable
      onPress={() => tour(0)}
      accessibilityRole="image"
      accessibilityLabel={label}
      accessibilityHint="Dokununca Limon yolu baştan gezer"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ paddingTop: 8, paddingBottom: 6 }}>
      <View style={{ flexDirection: 'row' }}>
        {widths.map((ww, i) => {
          const l = legs[i];
          const first = i === 0;
          const last = i === legs.length - 1;
          const transfer = l.mode === 'walk' && !first && !last;
          return (
            <View key={i} style={{ width: ww, alignItems: 'center' }}>
              <View style={{ height: TOP, flexDirection: 'row', alignItems: 'center', gap: 4, overflow: 'visible' }}>
                {l.mode === 'transit' ? (
                  <>
                    <LineBadge leg={l} />
                    <Display size={15} numberOfLines={1}>{`${l.stops} durak`}</Display>
                  </>
                ) : transfer ? (
                  <Label size={11} numberOfLines={1} style={{ fontFamily: fonts.bodySemi }}>
                    aktarma
                  </Label>
                ) : null}
              </View>
              <Svg width={ww} height={H}>
                {l.mode === 'walk' ? (
                  <Walk w={ww} first={first} last={last} />
                ) : (
                  <RideBar w={ww} leg={l} last={last} />
                )}
              </Svg>
              <Display size={16} numberOfLines={1}>{`${l.minutes} dk`}</Display>
            </View>
          );
        })}
      </View>
      {stops.length > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: 0, top: RIDE_TOP, transformOrigin: 'bottom' }, limonStyle]}>
          <Limon size={LIMON} happy={happy} />
        </Animated.View>
      )}
    </Pressable>
  );
}
