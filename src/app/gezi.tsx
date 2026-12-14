import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Share, View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink, Chip, Field, StepButton } from '@/components/Form';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { dayDate, parseDate, shortDate, toIso } from '@/data/dates';
import { citiesOf, removeTripLocally, renameTrip, setCityDays, setStartDate } from '@/data/repo';
import { useDb, useTrip, useTripState } from '@/data/trip';
import { useSync } from '@/data/useSync';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space, type PersonId } from '@/theme/tokens';

/** Trip settings: name, start date, cities and days, sharing, whose phone this is. */
export default function TripSettingsScreen() {
  const { trip } = useTripState();
  // The trip can disappear under this screen when it is removed.
  if (!trip) return null;
  return <TripSettings key={trip.id} />;
}

function TripSettings() {
  const db = useDb();
  const { trip, days, me, setMe } = useTrip();
  const cities = citiesOf(days);
  const [name, setName] = useState(trip.name);
  const [newCity, setNewCity] = useState('');

  const addCity = () => {
    const c = newCity.trim();
    if (!c) return;
    setNewCity('');
    if (!cities.some((x) => x.toLocaleLowerCase('tr') === c.toLocaleLowerCase('tr'))) setCityDays(db, trip.id, c, 1);
  };

  const remove = () => {
    const go = async () => {
      await removeTripLocally(db, trip.id);
      router.dismissTo('/geziler');
    };
    const msg = 'Gezi bu telefondan silinir. Ortaksa diğer telefonda kalır ve buraya geri gelmez.';
    if (Platform.OS === 'web') {
      go();
      return;
    }
    Alert.alert(`${trip.name} silinsin mi?`, msg, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: go },
    ]);
  };
  const start = trip.start_date ? parseDate(trip.start_date) : null;
  const end = dayDate(trip.start_date, days.length - 1);

  const shift = (n: number) => {
    const d = start ? new Date(start) : new Date();
    d.setDate(d.getDate() + n);
    setStartDate(db, trip.id, toIso(d));
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <BackLink label="Bugün" />
          <Button label="Tüm geziler" iconAfter="arrow" variant="dashed" display={false} height={40} onPress={() => router.push('/geziler')} />
        </View>
        <Display size={50} accessibilityRole="header" numberOfLines={2}>
          {trip.name}
        </Display>
        <View style={{ marginTop: space.md }}>
          <Field
            label="Gezinin adı"
            value={name}
            onChangeText={setName}
            onEndEditing={() => name.trim() && name.trim() !== trip.name && renameTrip(db, trip.id, name)}
            onBlur={() => name.trim() && name.trim() !== trip.name && renameTrip(db, trip.id, name)}
            returnKeyType="done"
          />
        </View>
      </View>

      <Ticket style={{ marginTop: space.lg }}>
        <TicketHeader title="Tarihler" right={`${days.length} gün`} />
        <TicketBody style={{ gap: 10 }}>
          {start ? (
            <>
              <Label>Başlangıç</Label>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <StepButton icon="minus" label="Bir gün önce" onPress={() => shift(-1)} />
                <Display size={34} style={{ flex: 1, textAlign: 'center' }}>
                  {shortDate(start)}
                </Display>
                <StepButton icon="plus" label="Bir gün sonra" onPress={() => shift(1)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
                <Chip label="-1 hafta" on={false} onPress={() => shift(-7)} />
                <Chip label="+1 hafta" on={false} onPress={() => shift(7)} />
                <Chip label="+1 ay" on={false} onPress={() => shift(30)} />
              </View>
              {end && <Body>Dönüş günü: {shortDate(end)}</Body>}
            </>
          ) : (
            <>
              <Hand color={me ? people[me].color : palette.ink} size={16}>
                tarihler belli değil. belli olunca buradan seç
              </Hand>
              <Button label="Tarih seç" onPress={() => shift(0)} variant="butter" />
            </>
          )}
        </TicketBody>
        <Perforation />
        <TicketBody roundBottom style={{ gap: 10, paddingBottom: 16 }}>
          <Label>Şehirler ve gün sayısı</Label>
          {cities.map((c) => {
            const n = days.filter((d) => d.city === c).length;
            const last = n <= 1 && cities.length > 1;
            return (
              <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Display size={30} style={{ flex: 1 }}>
                  {c}
                </Display>
                <StepButton
                  icon={last ? 'trash' : 'minus'}
                  label={last ? `${c} şehrini çıkar` : `${c} bir gün az`}
                  disabled={n <= 1 && cities.length === 1}
                  onPress={() => setCityDays(db, trip.id, c, n - 1)}
                />
                <Display size={30} style={{ width: 30, textAlign: 'center' }}>
                  {String(n)}
                </Display>
                <StepButton icon="plus" label={`${c} bir gün fazla`} disabled={n >= 14} onPress={() => setCityDays(db, trip.id, c, n + 1)} />
              </View>
            );
          })}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Field label="Şehir ekle" value={newCity} onChangeText={setNewCity} placeholder="Napoli" onSubmitEditing={addCity} returnKeyType="done" />
            </View>
            <StepButton icon="plus" label="Şehri ekle" disabled={!newCity.trim()} onPress={addCity} />
          </View>
          <Body size={13} color={palette.inkSoft}>
            Bir gün silinirse o güne eklenen yerler istek listesine döner.
          </Body>
        </TicketBody>
      </Ticket>

      <ShareTicket />

      <View style={{ marginHorizontal: space.lg, marginTop: space.xl, gap: 8 }}>
        <Label>Bu telefon kimin</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(Object.keys(people) as PersonId[]).map((p) => (
            <Chip key={p} label={people[p].name} on={me === p} color={people[p].color} onPress={() => setMe(p)} />
          ))}
        </View>
        <View style={{ marginTop: space.lg }}>
          <Button label="Bugüne dön" variant="dashed" display={false} height={48} onPress={() => router.back()} />
        </View>
        <View style={{ marginTop: space.md, alignItems: 'center' }}>
          <Button label="Bu geziyi telefondan sil" icon="trash" variant="outline" display={false} height={44} onPress={remove} />
        </View>
      </View>
    </Screen>
  );
}

function syncLine(lastOk: string | null) {
  if (!lastOk) return 'Henüz eşitlenmedi.';
  const d = new Date(lastOk);
  return `Son eşitleme ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}.`;
}

/** Pair with the other phone once; then every trip is shared. Code, status, manual sync. */
function ShareTicket() {
  const { me } = useTrip();
  const sync = useSync();
  const [busy, setBusy] = useState(false);
  if (!me) return null;
  const other = me === 'erkin' ? 'ezgi' : 'erkin';
  const name = people[other].name;
  const toThem = `${name}'${other === 'ezgi' ? 'ye' : 'e'}`;

  const status = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Body size={13} style={{ flex: 1 }} color={sync.error ? palette.coralDeep : palette.ink}>
        {sync.syncing ? 'Eşitleniyor.' : sync.error ?? syncLine(sync.lastOk)}
      </Body>
      <Button label="Şimdi eşitle" variant="dashed" display={false} height={44} onPress={sync.run} />
    </View>
  );

  return (
    <Ticket style={{ marginTop: space.xl }}>
      <TicketHeader title={`${name} ile ortak`} bg={people[other].color} />
      {!sync.available ? (
        <TicketBody roundBottom>
          <Body>Ortak düzenleme için Supabase ayarları eksik (.env.local).</Body>
        </TicketBody>
      ) : sync.paired && sync.code ? (
        <>
          <TicketBody style={{ gap: 6, alignItems: 'center', paddingVertical: 16 }}>
            <Body style={{ textAlign: 'center' }}>{`${name} ile eşleştiniz. Bütün geziler ortak, yeni açtıklarınız da.`}</Body>
            <Label style={{ marginTop: 8 }}>Eşleşme kodu</Label>
            <Display size={60} style={{ letterSpacing: 6 }} selectable>
              {sync.code}
            </Display>
            <Hand color={people[me].color} size={15}>
              {`${name.toLowerCase()} bunu bir kere yazacak, o kadar`}
            </Hand>
          </TicketBody>
          <Perforation />
          <TicketBody roundBottom style={{ gap: 10, paddingBottom: 14 }}>
            <Button
              label="Kodu gönder"
              icon="arrow"
              variant="coral"
              onPress={() =>
                Share.share({
                  message: `Tappa'da eşleşelim, bütün gezilerimiz ortak olsun. Kod: ${sync.code}\ntappa://katil?kod=${sync.code}`,
                })
              }
            />
            {status}
          </TicketBody>
        </>
      ) : (
        <TicketBody roundBottom style={{ gap: 10, paddingBottom: 14 }}>
          <Body>
            {sync.shared
              ? `Bu gezi ${name} ile ortak. Bir kere eşleşin, bütün geziler ortak olsun. Yeni açtıkların da kendiliğinden ${toThem} gider.`
              : `Bir kere eşleşin, bütün geziler ortak olsun. ${name} hepsini görür ve düzenler, yeni açtıkların da kendiliğinden gider. İnternet yokken de çalışır, bağlanınca eşitlenir.`}
          </Body>
          {sync.error && <Body color={palette.coralDeep}>{sync.error}</Body>}
          <Button
            label={busy ? 'Eşleşiyor' : `${name} ile eşleş`}
            variant="butter"
            onPress={async () => {
              setBusy(true);
              try {
                await sync.pair(me);
              } catch {
                // shown via sync.error
              } finally {
                setBusy(false);
              }
            }}
          />
          <Button label="Kodum var, katıl" variant="dashed" display={false} height={44} onPress={() => router.push('/katil')} />
          {sync.shared && status}
        </TicketBody>
      )}
    </Ticket>
  );
}
