import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button } from '@/components/Button';
import { Coupon } from '@/components/Coupon';
import { Dashed } from '@/components/Dashed';
import { DayRail } from '@/components/DayRail';
import { Limon, Star } from '@/components/Decor';
import { Drawer } from '@/components/Drawer';
import { Icon } from '@/components/Icon';
import { Perforation, Ticket, TicketBody, TicketHeader } from '@/components/Ticket';
import { Screen } from '@/components/Screen';
import { sampleCity, sampleDays } from '@/data/sample';
import { useStore } from '@/data/store';
import { Body, Display, Label } from '@/theme/Text';
import { fonts, line, palette, space } from '@/theme/tokens';

/** Bugün: what the app opens on during the trip. */
export default function Today() {
  const [day, setDay] = useState('05-14');
  const { stops, me, toggleVisited } = useStore();
  const info = sampleCity[day];
  const next = stops.find((s) => s.id === 's3')!;
  const rest = stops.filter((s) => s.id !== 's3');

  return (
    <Screen
      footer={
        <Drawer
          items={[
            { label: 'Biletler', icon: 'ticket', onPress: () => router.push('/bilet') },
            { label: 'Yerler', icon: 'pin', onPress: () => router.push('/gun') },
          ]}
        />
      }>
      <DayRail days={sampleDays} selected={day} onSelect={setDay} />

      <View style={{ paddingHorizontal: space.lg, paddingTop: 14, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Display size={66} style={{ lineHeight: 60 }} accessibilityRole="header">
            {info.city}
          </Display>
          <Body style={{ marginTop: 2 }}>
            {info.long}, {info.dayNo}. gün
          </Body>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 22 }}>
          <Star size={20} rotate={-10} />
          <Star size={13} rotate={14} color={palette.navy} />
          <Limon size={40} />
        </View>
      </View>

      <Ticket style={{ marginTop: space.md }}>
        <TicketHeader title="Sıradaki durak" right="Zamanlı giriş" />
        <TicketBody>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Display size={76} style={{ lineHeight: 70 }}>
              {next.time}
            </Display>
            <View style={{ flex: 1 }}>
              <Display size={27}>{next.name}</Display>
              <Body size={14} style={{ marginTop: 4 }}>
                2 kişi, 14:45’te kapıda
              </Body>
            </View>
          </View>
          <View style={{ marginTop: space.md, flexDirection: 'row', borderTopWidth: line.width, borderBottomWidth: line.width, borderColor: palette.ink }}>
            <Leg icon="walk" label="Yürü" value="6 dk" />
            <Dashed direction="vertical" />
            <Leg icon="bus" label="61 otobüs" value="4 durak" />
            <Dashed direction="vertical" />
            <Leg label="Toplam" value="22 dk" highlight />
          </View>
          <Body size={13} style={{ marginTop: 6 }}>
            En geç 14:23’te çıkın.
          </Body>
        </TicketBody>
        <Perforation />
        <TicketBody roundBottom style={{ flexDirection: 'row', gap: 10, paddingBottom: 14 }}>
          <Button
            label="Git"
            iconAfter="arrow"
            flex={1.2}
            onPress={() =>
              Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=Galleria+Borghese+Roma&travelmode=transit')
            }
          />
          <Button label="Bileti aç" icon="ticket" variant="outline" display={false} flex={1} onPress={() => router.push('/bilet')} />
        </TicketBody>
      </Ticket>

      <View style={{ marginHorizontal: space.lg, marginTop: 14 }}>
        <Display size={24} style={{ marginBottom: 6, letterSpacing: 0.5 }} accessibilityRole="header">
          Günün kalanı
        </Display>
        <View style={{ gap: 6 }}>
          {rest.map((s) => (
            <Coupon
              key={s.id}
              time={s.time}
              name={s.name}
              past={!!s.visitedBy}
              visitedBy={s.visitedBy}
              me={me}
              onToggleVisited={s.visitedBy ? () => toggleVisited(s.id) : undefined}
              right={s.walk ? <Body size={13}>{s.walk}</Body> : undefined}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

function Leg({ icon, label, value, highlight }: { icon?: 'walk' | 'bus'; label: string; value: string; highlight?: boolean }) {
  return (
    <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 7, paddingBottom: 6, backgroundColor: highlight ? palette.butter : 'transparent' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {icon && <Icon name={icon} size={16} />}
        <Label color={palette.ink} style={{ fontFamily: fonts.bodyBold, fontSize: 13 }}>
          {label}
        </Label>
      </View>
      <Display size={25}>{value}</Display>
    </View>
  );
}
