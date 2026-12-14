import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Limon } from '@/components/Decor';
import { BackLink, Chip, Field } from '@/components/Form';
import { Screen } from '@/components/Screen';
import { useSync } from '@/data/useSync';
import { useTripState } from '@/data/trip';
import { Body, Display, Label } from '@/theme/Text';
import { palette, people, space, type PersonId } from '@/theme/tokens';

/** Pair with the other phone using its six-letter code (or a tappa://katil?kod= link). Old per-trip codes still work. */
export default function Join() {
  const { kod } = useLocalSearchParams<{ kod?: string }>();
  const { me, setMe } = useTripState();
  const sync = useSync();
  const [code, setCode] = useState((kod ?? '').toUpperCase());
  const [who, setWho] = useState<PersonId | null>(me);
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (!who || code.trim().length < 6) return;
    setBusy(true);
    try {
      await setMe(who);
      await sync.join(code, who);
      router.dismissTo('/');
    } catch {
      // The error text comes from the sync context.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: space.lg, gap: 18 }}>
        <View>
          <BackLink label="Geri" />
          <Limon size={48} />
          <Display size={52} accessibilityRole="header">
            Eşleş
          </Display>
          <Body style={{ marginTop: 6 }}>Diğer telefonda gezi ayarlarının altında altı harfli bir eşleşme kodu var. Bir kere yazman yeterli.</Body>
        </View>
        {!sync.available ? (
          <Body color={palette.coralDeep}>Ortak düzenleme için Supabase ayarları eksik (.env.local).</Body>
        ) : (
          <>
            <Field label="Kod" big value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="37F16D" autoCapitalize="characters" maxLength={6} autoCorrect={false} />
            <View style={{ gap: 6 }}>
              <Label>Sen kimsin</Label>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(Object.keys(people) as PersonId[]).map((p) => (
                  <Chip key={p} label={people[p].name} on={who === p} color={people[p].color} onPress={() => setWho(p)} />
                ))}
              </View>
            </View>
            {sync.error && <Body color={palette.coralDeep}>{sync.error}</Body>}
            <Button label={busy ? 'Eşleşiyor' : 'Eşleş'} icon="check" onPress={go} />
            <Body size={13} color={palette.inkSoft}>
              Onun bütün gezileri bu telefona gelir, buradaki gezilerin de ona gider. Sonra açılan yeni geziler de iki telefonda birden olur.
            </Body>
          </>
        )}
      </View>
    </Screen>
  );
}
