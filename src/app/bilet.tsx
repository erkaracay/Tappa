import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { TearStub } from '@/components/TearStub';
import { Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { sampleTrain as t } from '@/data/sample';
import { Body, Display, Hand, Label } from '@/theme/Text';
import { fonts, line, palette, people, space } from '@/theme/tokens';

/**
 * Demo ticket until the wallet lands (next PR). Pull the stub to mark it used.
 */
export default function TicketScreen() {
  const [stubTorn, setStubTorn] = useState(false);
  return (
    <Screen
      footer={
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: 40 }}>
          {stubTorn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Body style={{ flex: 1 }}>Koçan 16 Mayıs sayfasına yapıştı.</Body>
              <Button label="Geri al" variant="dashed" display={false} height={48} onPress={() => setStubTorn(false)} />
            </View>
          ) : (
            <Button label="Bindik, koçanı kopar" variant="butter" icon="check" onPress={() => setStubTorn(true)} />
          )}
        </View>
      }>
      <View style={{ paddingHorizontal: space.lg }}>
        <Press
          onPress={() => router.back()}
          accessibilityLabel="Geri"
          style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -6, alignSelf: 'flex-start' }}>
          <Icon name="back" size={22} />
          <Body style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>Bugün</Body>
        </Press>
      </View>
      <Ticket style={{ marginTop: 6 }}>
        <TicketHeader title={t.kind} right={t.date} bg={palette.butter} fg={palette.ink} height={40} />
        <TicketBody style={{ paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <End city={t.from.city} station={t.from.station} time={t.from.time} />
            <View style={{ flex: 1, marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ flex: 1, borderTopWidth: 2, borderColor: palette.coralDeep, borderStyle: 'dashed' }} />
              <Icon name="train" size={20} color={palette.coralDeep} />
              <View style={{ flex: 1, borderTopWidth: 2, borderColor: palette.coralDeep, borderStyle: 'dashed' }} />
            </View>
            <End city={t.to.city} station={t.to.station} time={t.to.time} right />
          </View>
          <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: line.width, borderColor: palette.ink, flexDirection: 'row', gap: 24 }}>
            <Field k="Vagon" v={t.coach} />
            <Field k="Koltuk" v={t.seat} />
            <Field k="PNR" v={t.pnr} />
          </View>
          <Hand color={people[t.note.by].color} style={{ marginTop: 10 }}>
            {t.note.text}
          </Hand>
          <Body size={14} style={{ marginTop: 12 }}>
            Kondüktöre bu kodu gösterin.{'\n'}İnternet gerekmez.
          </Body>
        </TicketBody>
        <TearStub torn={stubTorn} onTear={() => setStubTorn(true)}>
          <Display size={24}>{`${t.from.city} - ${t.to.city} koçanı`}</Display>
          {!stubTorn && (
            <Label style={{ marginTop: 2 }}>Aşağı çekip koparabilirsin</Label>
          )}
        </TearStub>
      </Ticket>
    </Screen>
  );
}

function End({ city, station, time, right }: { city: string; station: string; time: string; right?: boolean }) {
  return (
    <View style={{ alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Display size={44} style={{ lineHeight: 44 }}>
        {city}
      </Display>
      <Body>{station}</Body>
      <Display size={34} style={{ lineHeight: 36 }}>
        {time}
      </Display>
    </View>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <View>
      <Label>{k}</Label>
      <Body style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>{v}</Body>
    </View>
  );
}
