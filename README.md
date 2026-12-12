# Tappa

Erkin ve Ezgi'nin İtalya gezisi (Roma, Floransa, Venedik) için gezi defteri. Gidilecek yerler, gün planı, biletler ve rezervasyonlar tek yerde; internet olmadan da açılır. Bilet satmaz, sadece alınmış biletleri saklar.

## Telefonda denemek (Expo Go)

1. Telefona **Expo Go** uygulamasını indir (App Store / Google Play).
2. Bilgisayarda Node.js 20 veya üstü olsun. Sonra:

   ```bash
   git clone https://github.com/erkaracay/tappa.git
   cd tappa
   npm install
   npx expo start
   ```

3. Terminalde çıkan QR kodu iPhone'da Kamera ile, Android'de Expo Go içinden okut.
   Telefon ile bilgisayar aynı Wi-Fi'da değilse `npx expo start --tunnel` kullan.

## Anahtarlar

`.env.example` dosyasını `.env.local` olarak kopyalayıp doldur. `.env.local` git'e girmez.

- `EXPO_PUBLIC_GOOGLE_MAPS_KEY`: Places API (New) ve Routes API açık bir Google Cloud anahtarı. Uygulamanın içine gömüldüğü için Google Cloud'da sadece bu API'lerle kısıtla ve günlük kota koy.
- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`: ortak düzenleme için (publishable key, service role değil).

Anahtar yoksa uygulama yine çalışır, sadece haritada bulma ve toplu taşıma süreleri görünmez.

## Ortak düzenleme (Supabase), bir kerelik kurulum

1. Supabase panelinde **SQL Editor > New query**, `supabase/migrations/0001_tappa.sql` dosyasının tamamını yapıştır, **Run**.
2. **Authentication > Sign In / Providers** altında **Allow anonymous sign-ins** açık olsun.
3. Uygulamada Bugün > limon > Gezi > **Paylaşımı aç**. Çıkan altı harfli kodu diğer telefonda "Kodum var, geziye katıl" ile yaz.

Her şey önce telefona yazılır; internet varken iki telefon eşitlenir (açılışta, uygulamaya dönünce, her değişiklikten sonra ve diğer telefonda bir şey değişince). Aynı satır iki yerde değiştiyse en son yazılan kazanır. Bilet dosyaları özel bir Storage klasörüne yüklenir ve diğer telefona indirilir.

## Komutlar

```bash
npx expo start        # geliştirme sunucusu
npm run lint          # ESLint
npm run typecheck     # TypeScript
npx expo install <p>  # paket ekleme (npm install yerine, SDK uyumlu sürüm seçer)
```

## Yapı

```
src/
  app/          Ekranlar (Expo Router): index = Bugün, kim = ilk açılış, gun/[id] = gün planı,
                yerler = istek listesi, yer/[id] = yer ekle/düzenle, gezi = tarihler ve şehirler,
                cuzdan = biletler, bilet/[id] = bilet, bilet-duzenle/[id] = bilet ekle/düzenle
  components/   Bilet parçaları: Ticket, Perforation, TearStub, Coupon, Scribble, DayRail, Drawer, Button
  theme/        Tasarım dili: tokens.ts (renk, font, boşluk) ve Text.tsx (Display, Body, Label, Hand)
  data/         Telefondaki veritabanı (expo-sqlite): schema.ts (tablolar, migration), repo.ts (okuma/yazma),
                trip.tsx (gezi ve "bu telefon kimin" bağlamı), dates.ts (tarih ve saat yardımcıları),
                tickets.ts (bilet cüzdanı), files.ts (PDF ve ekran görüntülerini telefona kopyalama, açma)
```

## Tasarım dili

- Düzen: "Bilet koçanı". Her şey bilet, kupon ve koçan gibi; delikli çizgiler, yarım daire çentikler.
- Palet (P19): zemin `#D6E0E8`, kağıt `#FFFDF6`, mürekkep `#1E1A1C`, lacivert `#1F4E79`, mercan `#C8432F`, tereyağı sarısı `#F2D56B`. Palet ileride değişebilir, o yüzden bileşenlerde ham renk kodu yok, hepsi `src/theme/tokens.ts` içinden.
- Fontlar: Big Shoulders Display (başlık, saat, bilet), Barlow (metin), Mali (el yazısı notlar).
- İki kişi, iki renk: Erkin lacivert, Ezgi mercan. Notlar ve "gezildi" çizgisi yazanın renginde.
- "Gezildi" işareti damga değil: yerin adının üstünden keçeli kalem çizgisi geçer.
- Alt sekme çubuğu yok. Üstte gün rayı, altta Biletler / Yerler çekmecesi.
