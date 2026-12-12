import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink, Chip, Field } from '@/components/Form';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { cityDayNo, dayDate, normalizeTime } from '@/data/dates';
import {
  addNote,
  addPlace,
  CITIES,
  deleteNote,
  deletePlace,
  getPlace,
  toggleVisited,
  updatePlace,
  useLive,
  type PlaceWithNotes,
} from '@/data/repo';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space, type PersonId } from '@/theme/tokens';

/** Add or edit a place. id = "yeni" for a new one (params: city, day). */
export default function PlaceEdit() {
  const params = useLocalSearchParams<{ id: string; city?: string; day?: string }>();
  const db = useDb();
  const isNew = params.id === 'yeni';
  const existing = useLive(() => (isNew ? Promise.resolve(null) : getPlace(db, params.id)), [params.id]);
  if (!isNew && existing === undefined) return null;
  if (!isNew && !existing) return null;
  return <Form key={existing?.id ?? 'new'} existing={existing ?? null} initialCity={params.city} initialDay={params.day || null} />;
}

function Form({ existing, initialCity, initialDay }: { existing: PlaceWithNotes | null; initialCity?: string; initialDay: string | null }) {
  const db = useDb();
  const { trip, days, me } = useTrip();
  const [name, setName] = useState(existing?.name ?? '');
  const [city, setCity] = useState(existing?.city ?? initialCity ?? CITIES[0]);
  const [dayId, setDayId] = useState<string | null>(existing ? existing.day_id : initialDay);
  const [time, setTime] = useState(existing?.time ?? '');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!me) return null;

  const cityDays = days.filter((d) => d.city === city);
  const color = people[me].color;

  const save = async () => {
    if (!name.trim()) return setError('Bir isim yaz.');
    const t = dayId && time.trim() ? normalizeTime(time) : null;
    if (dayId && time.trim() && !t) return setError('Saati 09:30 gibi yaz.');
    const input = { name, city, day_id: dayId, time: t };
    if (existing) {
      await updatePlace(db, existing.id, input);
      if (note.trim()) await addNote(db, existing.id, me, note);
    } else {
      await addPlace(db, trip.id, me, { ...input, note });
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ paddingHorizontal: space.lg, gap: 18 }}>
          <View>
            <BackLink label="Vazgeç" />
            <Display size={44} style={{ lineHeight: 44 }} accessibilityRole="header">
              {existing ? 'Yeri düzenle' : 'Yeni yer'}
            </Display>
          </View>

          <Field label="Yerin adı" big value={name} onChangeText={setName} placeholder="Colosseo" autoFocus={!existing} returnKeyType="done" />

          <View style={{ gap: 6 }}>
            <Label>Şehir</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {CITIES.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  on={c === city}
                  onPress={() => {
                    setCity(c);
                    if (dayId && days.find((d) => d.id === dayId)?.city !== c) setDayId(null);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Label>Nereye</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label="İstek listesi" on={dayId === null} onPress={() => setDayId(null)} color={palette.coral} />
              {cityDays.map((d) => {
                const date = dayDate(trip.start_date, d.idx);
                return (
                  <Chip
                    key={d.id}
                    label={`${cityDayNo(days, d)}. gün`}
                    small={date ? `${date.getDate()}.${date.getMonth() + 1}` : undefined}
                    on={dayId === d.id}
                    onPress={() => setDayId(d.id)}
                  />
                );
              })}
            </View>
          </View>

          {dayId && (
            <Field
              label="Saat (boş bırakabilirsin)"
              value={time}
              onChangeText={setTime}
              placeholder="09:30"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          )}

          <View style={{ gap: 6 }}>
            {existing && existing.notes.length > 0 && <Label>Notlar</Label>}
            {existing?.notes.map((n) => (
              <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Hand color={people[n.by].color} size={16} style={{ flex: 1 }}>
                  {n.text}
                </Hand>
                {n.by === me && (
                  <Press onPress={() => deleteNote(db, n.id)} accessibilityLabel="Notu sil" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="trash" size={18} color={palette.inkSoft} />
                  </Press>
                )}
              </View>
            ))}
            <Field label={`${people[me].name}'in notu`} hand color={color} value={note} onChangeText={setNote} placeholder="bilet kapıda alınmıyor" multiline />
          </View>

          {error && <Body color={palette.coralDeep}>{error}</Body>}

          <Button label="Kaydet" icon="check" onPress={save} />

          {existing && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                label={existing.visited_by ? 'Çizgiyi kaldır' : 'Gezildi'}
                variant="dashed"
                display={false}
                height={48}
                flex={1}
                onPress={async () => {
                  await toggleVisited(db, existing.id, me as PersonId);
                  router.back();
                }}
              />
              <Button
                label="Sil"
                icon="trash"
                variant="outline"
                display={false}
                height={48}
                flex={1}
                onPress={async () => {
                  await deletePlace(db, existing.id);
                  router.back();
                }}
              />
            </View>
          )}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
