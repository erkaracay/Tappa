import { router } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink, Chip, StepButton } from '@/components/Form';
import { Screen } from '@/components/Screen';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { dayDate, parseDate, shortDate, toIso } from '@/data/dates';
import { CITIES, setCityDays, setStartDate } from '@/data/repo';
import { useDb, useTrip } from '@/data/trip';
import { useSync } from '@/data/useSync';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { palette, people, space, type PersonId } from '@/theme/tokens';

/** Trip settings: start date, days per city, whose phone this is. */
export default function TripSettings() {
  const db = useDb();
  const { trip, days, me, setMe } = useTrip();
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
        <BackLink label="Bugün" />
        <Display size={50} style={{ lineHeight: 50 }} accessibilityRole="header">
          Gezi
        </Display>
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
          {CITIES.map((c) => {
            const n = days.filter((d) => d.city === c).length;
            return (
              <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Display size={30} style={{ flex: 1 }}>
                  {c}
                </Display>
                <StepButton icon="minus" label={`${c} bir gün az`} disabled={n <= 1} onPress={() => setCityDays(db, trip.id, c, n - 1)} />
                <Display size={30} style={{ width: 30, textAlign: 'center' }}>
                  {String(n)}
                </Display>
                <StepButton icon="plus" label={`${c} bir gün fazla`} disabled={n >= 14} onPress={() => setCityDays(db, trip.id, c, n + 1)} />
              </View>
            );
          })}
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
      </View>
    </Screen>
  );
}

function syncLine(lastOk: string | null) {
  if (!lastOk) return 'Henüz eşitlenmedi.';
  const d = new Date(lastOk);
  return `Son eşitleme ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}.`;
}

/** Share the trip with the other phone: invite code, status, manual sync. */
function ShareTicket() {
  const { me } = useTrip();
  const sync = useSync();
  const [busy, setBusy] = useState(false);
  if (!me) return null;
  const other = me === 'erkin' ? 'ezgi' : 'erkin';

  return (
    <Ticket style={{ marginTop: space.xl }}>
      <TicketHeader title={`${people[other].name} ile ortak`} bg={people[other].color} />
      {!sync.available ? (
        <TicketBody roundBottom>
          <Body>Ortak düzenleme için Supabase ayarları eksik (.env.local).</Body>
        </TicketBody>
      ) : sync.shared && sync.code ? (
        <>
          <TicketBody style={{ gap: 6, alignItems: 'center', paddingVertical: 16 }}>
            <Label>Katılma kodu</Label>
            <Display size={60} style={{ letterSpacing: 6, lineHeight: 60 }} selectable>
              {sync.code}
            </Display>
            <Hand color={people[me].color} size={15}>
              {`${people[other].name.toLowerCase()} bunu kendi telefonunda yazacak`}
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
                  message: `Tappa'da İtalya gezimize katıl. Kod: ${sync.code}\ntappa://katil?kod=${sync.code}`,
                })
              }
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Body size={13} style={{ flex: 1 }} color={sync.error ? palette.coralDeep : palette.ink}>
                {sync.syncing ? 'Eşitleniyor.' : sync.error ?? syncLine(sync.lastOk)}
              </Body>
              <Button label="Şimdi eşitle" variant="dashed" display={false} height={44} onPress={sync.run} />
            </View>
          </TicketBody>
        </>
      ) : (
        <TicketBody roundBottom style={{ gap: 10, paddingBottom: 14 }}>
          <Body>{`Paylaşınca ${people[other].name} aynı geziyi görür ve düzenler. İnternet yokken de çalışır, bağlanınca eşitlenir.`}</Body>
          {sync.error && <Body color={palette.coralDeep}>{sync.error}</Body>}
          <Button
            label={busy ? 'Açılıyor' : 'Paylaşımı aç'}
            variant="butter"
            onPress={async () => {
              setBusy(true);
              try {
                await sync.share(me);
              } catch {
                // shown via sync.error
              } finally {
                setBusy(false);
              }
            }}
          />
          <Button label="Kodum var, katıl" variant="dashed" display={false} height={44} onPress={() => router.push('/katil')} />
        </TicketBody>
      )}
    </Ticket>
  );
}
