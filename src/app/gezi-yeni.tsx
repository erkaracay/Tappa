import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink, Field, StepButton } from '@/components/Form';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { createTrip, ITALY_PRESET, type CityPlan } from '@/data/repo';
import { useDb, useTripState } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space } from '@/theme/tokens';

/** New trip: a name and the cities with how many days each. Dates come later. */
export default function NewTrip() {
  const db = useDb();
  const { me, trips } = useTripState();
  const [name, setName] = useState('');
  const [plan, setPlan] = useState<CityPlan[]>([]);
  const [city, setCity] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const color = me ? people[me].color : palette.ink;
  const total = plan.reduce((n, c) => n + c.days, 0);

  const addCity = () => {
    const c = city.trim();
    if (!c) return;
    setCity('');
    setError(null);
    if (plan.some((p) => p.city.toLocaleLowerCase('tr') === c.toLocaleLowerCase('tr'))) return;
    setPlan([...plan, { city: c, days: 2 }]);
  };

  const step = (i: number, d: number) => {
    const next = plan.map((p, j) => (j === i ? { ...p, days: p.days + d } : p)).filter((p) => p.days > 0);
    setPlan(next);
  };

  const create = async () => {
    // A city typed but not added yet still counts.
    const all = city.trim() ? [...plan, { city: city.trim(), days: 2 }] : plan;
    if (!name.trim()) return setError('Geziye bir ad ver.');
    if (!all.length) return setError('En az bir şehir ekle.');
    setBusy(true);
    try {
      await createTrip(db, name, all, null);
      router.dismissTo('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ paddingHorizontal: space.lg }}>
          <BackLink label="Geziler" />
          <Display size={50} accessibilityRole="header">
            Yeni gezi
          </Display>
          <Body style={{ marginTop: 4 }}>Tarihleri sonra, belli olunca seçersin.</Body>
        </View>

        {trips.length === 0 && plan.length === 0 && (
          <Press
            haptic="light"
            onPress={() => {
              setName((n) => n || 'İtalya');
              setPlan(ITALY_PRESET);
            }}
            accessibilityLabel="İtalya gezisiyle başla"
            style={{ marginHorizontal: space.lg, marginTop: space.lg }}>
            <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: palette.ink, borderRadius: 6, padding: 14, gap: 2 }}>
              <Label>Hazır başla</Label>
              <Display size={30}>İtalya</Display>
              <Hand color={color} size={15}>
                roma 3, floransa 2, venedik 2 gün
              </Hand>
            </View>
          </Press>
        )}

        <View style={{ marginHorizontal: space.lg, marginTop: space.lg }}>
          <Field label="Gezinin adı" value={name} onChangeText={setName} placeholder="İtalya, Lizbon hafta sonu" returnKeyType="next" />
        </View>

        <Ticket style={{ marginTop: space.lg }}>
          <TicketHeader title="Şehirler" right={total ? `${total} gün` : undefined} />
          <TicketBody style={{ gap: 10, paddingVertical: 14 }}>
            {plan.length === 0 ? (
              <Hand color={color} size={15}>
                gideceğiniz sırayla ekleyin
              </Hand>
            ) : (
              plan.map((p, i) => (
                <View key={p.city} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Display size={30} style={{ flex: 1 }} numberOfLines={1}>
                    {p.city}
                  </Display>
                  <StepButton icon={p.days <= 1 ? 'trash' : 'minus'} label={p.days <= 1 ? `${p.city} şehrini çıkar` : `${p.city} bir gün az`} onPress={() => step(i, -1)} />
                  <Display size={30} style={{ width: 30, textAlign: 'center' }}>
                    {String(p.days)}
                  </Display>
                  <StepButton icon="plus" label={`${p.city} bir gün fazla`} disabled={p.days >= 14} onPress={() => step(i, 1)} />
                </View>
              ))
            )}
          </TicketBody>
          <Perforation />
          <TicketBody roundBottom style={{ paddingVertical: 14 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}>
                <Field label="Şehir ekle" value={city} onChangeText={setCity} placeholder="Roma" onSubmitEditing={addCity} returnKeyType="done" />
              </View>
              <StepButton icon="plus" label="Şehri ekle" disabled={!city.trim()} onPress={addCity} />
            </View>
          </TicketBody>
        </Ticket>

        <View style={{ marginHorizontal: space.lg, marginTop: space.xl, gap: 10 }}>
          {error && <Body color={palette.coralDeep}>{error}</Body>}
          <Button label={busy ? 'Açılıyor' : 'Geziyi aç'} icon="check" onPress={create} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
