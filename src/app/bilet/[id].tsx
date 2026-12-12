import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink } from '@/components/Form';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { TearStub } from '@/components/TearStub';
import { Ticket as TicketShell, TicketBody, TicketHeader } from '@/components/Ticket';
import { kindLook, TicketMain } from '@/components/TicketLook';
import { cityDayNo, longDate } from '@/data/dates';
import { openFile } from '@/data/files';
import { useLive } from '@/data/repo';
import { getTicket, setTicketUsed, TICKET_KINDS } from '@/data/tickets';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { fonts, line, palette, people, radius, space } from '@/theme/tokens';

/** One ticket, full size. Files open offline. Pull the stub when used. */
export default function TicketView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const { trip, days, me } = useTrip();
  const t = useLive(() => getTicket(db, id), [id]);
  if (!t || !me) return null;

  const k = TICKET_KINDS[t.kind];
  const day = days.find((d) => d.id === t.day_id);
  const date = day ? longDate(trip.start_date, day.idx) ?? `${day.city}, ${cityDayNo(days, day)}. gün` : null;
  const torn = !!t.used_by;
  const images = t.files.filter((f) => f.mime.startsWith('image/'));
  const docs = t.files.filter((f) => !f.mime.startsWith('image/'));
  const fields = [
    ['Koltuk', t.seat],
    ['Kod', t.code],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <Screen
      footer={
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: 34 }}>
          {torn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Body style={{ flex: 1 }}>Koçan kopartıldı. Anı sayfasına gidecek.</Body>
              <Button label="Geri al" variant="dashed" display={false} height={48} onPress={() => setTicketUsed(db, t.id, null)} />
            </View>
          ) : (
            <Button label={k.tear} variant="butter" icon="check" onPress={() => setTicketUsed(db, t.id, me)} />
          )}
        </View>
      }
      contentContainerStyle={{ paddingBottom: 160 }}>
      <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <BackLink label="Biletler" />
        <Press
          onPress={() => router.push({ pathname: '/bilet-duzenle/[id]', params: { id: t.id } })}
          accessibilityLabel="Bileti düzenle"
          style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="pen" size={18} />
          <Body style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>Düzenle</Body>
        </Press>
      </View>

      <TicketShell style={{ marginTop: 6 }}>
        <TicketHeader title={k.title} right={date ?? undefined} bg={kindLook[t.kind].bg} fg={kindLook[t.kind].fg} height={40} />
        <TicketBody style={{ paddingVertical: 14 }}>
          <TicketMain t={t} />
          {fields.length > 0 && (
            <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: line.width, borderColor: palette.ink, flexDirection: 'row', gap: 24 }}>
              {fields.map(([label, v]) => (
                <View key={label}>
                  <Label>{label}</Label>
                  <Body selectable style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22 }}>
                    {v}
                  </Body>
                </View>
              ))}
            </View>
          )}
          {t.extra ? (
            <Body selectable style={{ marginTop: 10 }}>
              {t.extra}
            </Body>
          ) : null}
          {t.note && t.note_by ? (
            <Hand color={people[t.note_by].color} style={{ marginTop: 10 }}>
              {t.note}
            </Hand>
          ) : null}

          {images.map((f) => (
            <Press key={f.id} haptic="none" onPress={() => openFile(f.uri)} accessibilityLabel={`${f.name}, büyüt`} style={{ marginTop: 12 }}>
              <Image source={{ uri: f.uri }} contentFit="contain" style={{ width: '100%', aspectRatio: 0.75, borderRadius: radius.coupon, backgroundColor: palette.ground }} />
            </Press>
          ))}
          {docs.map((f) => (
            <Press
              key={f.id}
              onPress={() => openFile(f.uri)}
              accessibilityLabel={`${f.name} dosyasını aç`}
              style={{ marginTop: 10, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: line.width, borderColor: palette.ink, borderRadius: radius.button, paddingHorizontal: 12 }}>
              <Icon name="file" size={22} />
              <Body style={{ flex: 1, fontFamily: fonts.bodyBold }} numberOfLines={1}>
                {f.name}
              </Body>
              <Icon name="arrow" size={20} />
            </Press>
          ))}
          {t.files.length > 0 && (
            <Label style={{ marginTop: 8 }}>Dosyalar telefonda, internet gerekmez.</Label>
          )}
        </TicketBody>
        <TearStub torn={torn} onTear={() => setTicketUsed(db, t.id, me)}>
          <Display size={24}>{t.origin && t.destination ? `${t.origin} - ${t.destination} koçanı` : `${t.title} koçanı`}</Display>
          {torn ? (
            <Hand color={people[t.used_by!].color}>{date ?? ''}</Hand>
          ) : (
            <Label style={{ marginTop: 2 }}>Aşağı çekip koparabilirsin</Label>
          )}
        </TearStub>
      </TicketShell>
    </Screen>
  );
}
