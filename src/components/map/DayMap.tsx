import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import type { LatLng } from '@/lib/google';
import { mapStyle } from '@/theme/mapStyle';
import { line, palette } from '@/theme/tokens';
import { PIN_BOX, StayPin, StopPin } from './Pins';
import type { DayMapProps } from './types';

const ll = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });

/**
 * The day on a real Google map: numbered ticket pins, ride lines in their
 * signage colour with an ink outline, dotted walks in between.
 */
export function DayMap({ stops, stay, lines, focusId, onPressStop, padding, fallback, showsUser, ref }: DayMapProps) {
  const map = useRef<MapView>(null);
  const all = [...(stay ? [stay.at] : []), ...stops.map((s) => s.at)];
  const edge = { top: padding.top + 40, bottom: padding.bottom + 30, left: 48, right: 48 };

  const fit = () => {
    if (all.length > 1) map.current?.fitToCoordinates(all.map(ll), { edgePadding: edge, animated: true });
    else if (all.length === 1) map.current?.animateCamera({ center: ll(all[0]), zoom: 15 }, { duration: 400 });
  };
  useImperativeHandle(ref, () => ({
    focus: (at) => map.current?.animateCamera({ center: ll(at), zoom: 15.5 }, { duration: 450 }),
    fit,
  }));

  const first = all[0] ?? fallback;
  return (
    <MapView
      ref={map}
      provider={PROVIDER_GOOGLE}
      style={StyleSheet.absoluteFill}
      customMapStyle={mapStyle}
      initialRegion={{ ...ll(first), latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      mapPadding={{ top: padding.top, bottom: padding.bottom, left: 0, right: 0 }}
      onMapReady={fit}
      showsUserLocation={showsUser}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
    >
      {lines.map((l) => [
        l.outline ? (
          <Polyline key={`${l.key}-o`} coordinates={l.points.map(ll)} strokeColor={palette.ink} strokeWidth={l.width + line.width * 2} zIndex={1} lineCap="round" lineJoin="round" />
        ) : null,
        <Polyline
          key={l.key}
          coordinates={l.points.map(ll)}
          strokeColor={l.color}
          strokeWidth={l.width}
          lineDashPattern={l.dashed ? [2, 6] : undefined}
          zIndex={2}
          lineCap="round"
          lineJoin="round"
        />,
      ])}
      {stay && (
        <Pin at={stay.at} watch="stay" z={3} label={`Konaklama, ${stay.name}`}>
          <StayPin />
        </Pin>
      )}
      {stops.map((s) => (
        <Pin
          key={s.id}
          at={s.at}
          watch={`${s.id}${s.id === focusId}${s.next}${s.visitedBy}`}
          z={s.id === focusId ? 10 : s.next ? 6 : 4}
          label={`${s.n}. durak, ${s.name}`}
          onPress={() => onPressStop(s.id)}
        >
          <StopPin n={s.n} next={s.next} visitedBy={s.visitedBy} focused={s.id === focusId} />
        </Pin>
      ))}
    </MapView>
  );
}

/**
 * Custom view markers are snapshotted into images. Let the snapshot follow
 * the view for a moment after a change, then freeze it so panning stays smooth.
 */
function Pin({ at, watch, z, label, onPress, children }: { at: LatLng; watch: string; z: number; label: string; onPress?: () => void; children: React.ReactNode }) {
  const [tracks, setTracks] = useState(true);
  const [seen, setSeen] = useState(watch);
  if (seen !== watch) {
    setSeen(watch);
    setTracks(true);
  }
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 500);
    return () => clearTimeout(t);
  }, [watch]);
  return (
    <Marker
      coordinate={ll(at)}
      anchor={{ x: 0.5, y: 1 }}
      tracksViewChanges={tracks}
      zIndex={z}
      onPress={onPress}
      accessibilityLabel={label}
      style={{ width: PIN_BOX.w, height: PIN_BOX.h }}
    >
      {children}
    </Marker>
  );
}
