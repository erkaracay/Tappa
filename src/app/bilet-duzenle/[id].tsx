import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { BackLink, Chip, Field } from '@/components/Form';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { cityDayNo, dayDate, normalizeTime } from '@/data/dates';
import { deleteLocalFile, pickDocument, pickScreenshots, type PickedFile } from '@/data/files';
import { getDayPlaces, useLive } from '@/data/repo';
import {
  addTicketFile,
  deleteTicket,
  getTicket,
  removeTicketFile,
  saveTicket,
  TICKET_KINDS,
  type TicketFile,
  type TicketKind,
} from '@/data/tickets';
import { useDb, useTrip } from '@/data/trip';
import { Body, Display, Label } from '@/theme/Text';
import { fonts, line, palette, people, radius, space } from '@/theme/tokens';

type Existing = NonNullable<Awaited<ReturnType<typeof getTicket>>>;

/** Add or edit a ticket. id = "yeni" for a new one (param day optional). */
export default function TicketEdit() {
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  const db = useDb();
  const isNew = id === 'yeni';
  const existing = useLive(() => (isNew ? Promise.resolve(null) : getTicket(db, id)), [id]);
  if (existing === undefined || (!isNew && !existing)) return null;
  return <Form key={existing?.id ?? 'new'} existing={existing} initialDay={day || null} />;
}

function Form({ existing, initialDay }: { existing: Existing | null; initialDay: string | null }) {
  const db = useDb();
  const { trip, days, me } = useTrip();
  const [kind, setKind] = useState<TicketKind>(existing?.kind ?? 'tren');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [dayId, setDayId] = useState<string | null>(existing ? existing.day_id : initialDay);
  const [placeId, setPlaceId] = useState<string | null>(existing?.place_id ?? null);
  const [time, setTime] = useState(existing?.time ?? '');
  const [arrive, setArrive] = useState(existing?.arrive_time ?? '');
  const [origin, setOrigin] = useState(existing?.origin ?? '');
  const [destination, setDestination] = useState(existing?.destination ?? '');
  const [code, setCode] = useState(existing?.code ?? '');
  const [seat, setSeat] = useState(existing?.seat ?? '');
  const [extra, setExtra] = useState(existing?.extra ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [files, setFiles] = useState<(TicketFile | (PickedFile & { id?: undefined }))[]>(existing?.files ?? []);
  const [removed, setRemoved] = useState<TicketFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Only the essentials show at first; the rest opens on demand (already open when editing a filled ticket).
  const [more, setMore] = useState(
    !!existing &&
      !!(existing.time || existing.arrive_time || existing.code || existing.seat || existing.extra || existing.note || existing.place_id),
  );
  const places = useLive(() => (dayId ? getDayPlaces(db, dayId) : Promise.resolve([])), [dayId]);
  if (!me) return null;

  const k = TICKET_KINDS[kind];
  const noteColor = people[existing?.note_by ?? me].color;

  const add = async (pick: () => Promise<PickedFile[]>) => {
    try {
      const got = await pick();
      setFiles((f) => [...f, ...got]);
    } catch {
      setError('Dosya eklenemedi.');
    }
  };

  const save = async () => {
    const t = time.trim() ? normalizeTime(time) : null;
    const a = arrive.trim() ? normalizeTime(arrive) : null;
    if ((time.trim() && !t) || (arrive.trim() && !a)) return setError('Saati 09:30 gibi yaz.');
    const name = title.trim() || k.title;
    if (!k.transport && !title.trim() && files.length === 0) return setError('Bir isim yaz ya da dosya ekle.');
    const ticketId = await saveTicket(
      db,
      trip.id,
      me,
      {
        kind,
        title: name,
        day_id: dayId,
        place_id: placeId,
        time: t,
        arrive_time: k.transport ? a : null,
        origin: k.transport ? origin : null,
        destination: k.transport ? destination : null,
        code,
        seat,
        extra,
        note,
        note_by: existing?.note_by ?? me,
      },
      existing?.id,
    );
    for (const f of files) if (!f.id) await addTicketFile(db, ticketId, f);
    for (const f of removed) {
      await removeTicketFile(db, f.id);
      deleteLocalFile(f.uri);
    }
    router.back();
  };

  return (
    <>
      <Screen>
        <View style={{ paddingHorizontal: space.lg, gap: 18 }}>
          <View>
            <BackLink label="Vazgeç" />
            <Display size={44} accessibilityRole="header">
              {existing ? 'Bileti düzenle' : 'Yeni bilet'}
            </Display>
            <Body size={14} style={{ marginTop: 4 }}>
              Alınmış bileti saklar, bilet satmaz.
            </Body>
          </View>

          <View style={{ gap: 6 }}>
            <Label>Ne bileti</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(Object.keys(TICKET_KINDS) as TicketKind[]).map((key) => (
                <Chip key={key} label={TICKET_KINDS[key].label} on={kind === key} onPress={() => setKind(key)} />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>Bilet dosyaları (PDF ya da ekran görüntüsü)</Label>
            {files.map((f, i) => (
              <View
                key={f.id ?? f.uri}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: palette.paper,
                  borderRadius: radius.button,
                  padding: 8,
                }}
              >
                {f.mime.startsWith('image/') ? (
                  <Image source={{ uri: f.uri }} style={{ width: 40, height: 52, borderRadius: 4 }} contentFit="cover" />
                ) : (
                  <View
                    style={{
                      width: 40,
                      height: 52,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name="file" size={26} />
                  </View>
                )}
                <Body style={{ flex: 1 }} numberOfLines={1}>
                  {f.name}
                </Body>
                <Press
                  onPress={() => {
                    if (f.id) setRemoved((r) => [...r, f as TicketFile]);
                    else deleteLocalFile(f.uri);
                    setFiles((all) => all.filter((_, j) => j !== i));
                  }}
                  accessibilityLabel={`${f.name} dosyasını çıkar`}
                  style={{
                    width: 44,
                    height: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="trash" size={18} color={palette.inkSoft} />
                </Press>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                label="Dosya, PDF"
                icon="file"
                variant="dashed"
                display={false}
                height={48}
                flex={1}
                onPress={() => add(pickDocument)}
              />
              <Button
                label="Fotoğraflar"
                icon="image"
                variant="dashed"
                display={false}
                height={48}
                flex={1}
                onPress={() => add(pickScreenshots)}
              />
            </View>
          </View>

          {k.transport ? (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Field label="Nereden" value={origin} onChangeText={setOrigin} placeholder="Roma" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Nereye" value={destination} onChangeText={setDestination} placeholder="Firenze" />
                </View>
              </View>
            </View>
          ) : (
            <Field
              label="Adı"
              big
              value={title}
              onChangeText={setTitle}
              placeholder={kind === 'restoran' ? 'Da Enzo' : 'Galleria Borghese'}
            />
          )}

          <View style={{ gap: 6 }}>
            <Label>Hangi gün</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip
                label="Tarihsiz"
                on={dayId === null}
                onPress={() => {
                  setDayId(null);
                  setPlaceId(null);
                }}
              />
              {days.map((d) => {
                const date = dayDate(trip.start_date, d.idx);
                return (
                  <Chip
                    key={d.id}
                    label={date ? `${date.getDate()}.${date.getMonth() + 1}` : `${d.city.slice(0, 3)} ${cityDayNo(days, d)}`}
                    small={date ? d.city : undefined}
                    on={dayId === d.id}
                    onPress={() => {
                      setDayId(d.id);
                      setPlaceId(null);
                    }}
                  />
                );
              })}
            </View>
          </View>

          <Press
            haptic="light"
            onPress={() => setMore((m) => !m)}
            accessibilityLabel={more ? 'Ayrıntıları gizle' : 'Daha fazla ayrıntı'}
            accessibilityState={{ expanded: more }}
            style={{
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderTopWidth: line.width,
              borderColor: palette.ink,
              paddingTop: 10,
            }}
          >
            <Icon name={more ? 'minus' : 'plus'} size={18} />
            <View style={{ flex: 1 }}>
              <Body style={{ fontFamily: fonts.bodyBold }}>{more ? 'Ayrıntıları gizle' : 'Daha fazla ayrıntı'}</Body>
              {!more && (
                <Body size={13} color={palette.inkSoft}>
                  {k.transport ? 'Saatler, PNR, koltuk, not. Hepsi isteğe bağlı.' : 'Saat, plandaki yer, kod, not. Hepsi isteğe bağlı.'}
                </Body>
              )}
            </View>
          </Press>

          {more && k.transport && (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Kalkış"
                    value={time}
                    onChangeText={setTime}
                    placeholder="09:10"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Varış"
                    value={arrive}
                    onChangeText={setArrive}
                    placeholder="10:46"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
              <Field label="Başlık" value={title} onChangeText={setTitle} placeholder="Frecciarossa 9515" />
            </View>
          )}
          {more && !k.transport && (
            <Field
              label="Saat"
              value={time}
              onChangeText={setTime}
              placeholder="15:00"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          )}

          {more && dayId && places && places.length > 0 && !k.transport && (
            <View style={{ gap: 6 }}>
              <Label>Plandaki hangi yerin bileti</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Chip label="Hiçbiri" on={placeId === null} onPress={() => setPlaceId(null)} />
                {places.map((p) => (
                  <Chip key={p.id} label={p.name} on={placeId === p.id} onPress={() => setPlaceId(p.id)} />
                ))}
              </View>
            </View>
          )}

          {more && (
            <View style={{ gap: 18 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label={k.transport ? 'PNR, rezervasyon kodu' : 'Rezervasyon kodu'}
                    value={code}
                    onChangeText={setCode}
                    autoCapitalize="characters"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label={k.transport ? 'Vagon, koltuk' : 'Kişi, masa'} value={seat} onChangeText={setSeat} />
                </View>
              </View>
              <Field label="Adres, kapı, ek bilgi" value={extra} onChangeText={setExtra} multiline />
              <Field label="Not" hand color={noteColor} value={note} onChangeText={setNote} placeholder="koridor bana kalsın" multiline />
            </View>
          )}

          {error && <Body color={palette.coralDeep}>{error}</Body>}
          <Button label="Kaydet" icon="check" onPress={save} />
          {existing && (
            <Button
              label="Bileti sil"
              icon="trash"
              variant="outline"
              display={false}
              height={48}
              onPress={async () => {
                await deleteTicket(db, existing.id);
                router.dismissTo('/cuzdan');
              }}
            />
          )}
          <View style={{ height: line.width }} />
          <Body size={13} color={palette.inkSoft} style={{ fontFamily: fonts.body }}>
            Dosyalar telefonun içine kopyalanır, internetsiz açılır.
          </Body>
        </View>
      </Screen>
    </>
  );
}
