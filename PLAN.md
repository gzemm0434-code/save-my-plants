# Save My Plants — Ürün ve Ekran Planı

**Save My Plants**, ev bitkisi sahipleri için geliştirilmiş **"Acil Bitki Doktoru + Sıcak Dijital Bitki Rafı"** mobil uygulamasıdır (Expo / React Native + TypeScript, Android & iOS uyumlu).

> **Tasarım Dili:** Sıcak keten arka plan (`#FAF8F3`), derin botanik orman yeşili (`#2D5A3F`), adaçayı tonları (`#7FA88B` / `#E7F0EA`), ahşap raf dokusu (`#D4A373` / `#A9744F`), terakota (`#C86D51`), yumuşak kehribar uyarıları ve yüksek kontrastlı koyu kömür tipografi (`#1F2922`). Başlıklarda editoryal serif (`Playfair Display`), arayüz metinlerinde modern sans-serif (`Plus Jakarta Sans`) kullanılır.

---

## 1. İlk Açılış (Welcome) ve Kalıcı Navigasyon

### Ekran 0: Karşılama Ekranı (`WelcomeScreen`)
İlk kurulumda açılır (`hasCompletedOnboarding` yerelde kalıcıdır; geri dönen kullanıcılar doğrudan rafına geçer).
- **Üst Dil Seçici (`EN / TR / ES / DE`):** İlk ekrandan dili değiştirme imkanı.
- **Marka Kimliği & Sıcak Ahşap Raf İllüstrasyonu:** Save My Plants logosu, tek satırlık değer önerisi ve 3 özellik etiketi (*AI Leaf Doctor*, *Cozy Wood Shelf*, *Pet Safety*).
- **`Başla (Get Started)` Ana Butonu:** Yumuşak geçişle ana uygulamayı açar ve karşılama tamamlanma durumunu kalıcı olarak kaydeder.

### Üst Bilgi Çubuğu (Ana Sekmelerde Ortak — `AppHeader`)
Geniş Safe Area üst boşluğu ve ferah yatay boşluk (`paddingHorizontal: 20`) ile küçük/büyük tüm telefonlarda rahat okunur:
| Eleman / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Save My Plants Logosu** | Uygulama markasını gösterir; `Rafım` sekmesine döner. |
| **Dil Seçici (`🌐 EN / TR / ES / DE ▾`)** | Dil seçim açılır penceresini (sheet) açar. Seçilen dil tüm ekranlarda, bitki bakım notlarında, öneri kartlarında, semptom rehberinde ve PRO ekranında anında güncellenir ve kalıcı saklanır. |
| **Evcil Hayvan Modu (`🐾 Pets`)** | PRO kullanıcılarda raftaki kedi/köpek için zehirli bitkileri doğrudan uyarı rozetleriyle işaretler. Ücretsiz kullanıcılarda 1 ücretsiz kontrol hakkı kullanılmadıysa bilgilendirme gösterir; hak dolduğunda `Ücretsiz Evcil Hayvan Kontrolü Doldu (1/1)` kilidini açarak PRO'ya yönlendirir. |

### Alt Sekme Çubuğu (5 Öğeli Yüzen Kapsül Bar)
| Sekme / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Rafım (`Shelf`)** | Çok katlı sıcak ahşap bitki rafını (Ana Ekran) açar. |
| **Bakım (`Care`)** | Günlük sulama görevlerini, geciken bitkileri ve 3 günlük kurtarma kontrollerini açar. Geciken görev varsa üzerinde mercan rengi bildirim noktası görünür. |
| **Merkez Yüzen `+` Butonu** | Alt eylem penceresini (`Save My Plants'e Ekle`) açar; kullanıcıya **Bitkiyi Tara & Tanımla** veya **100 Türden Seç** seçeneklerini sunar. |
| **Rehber (`Guide`)** | Semptom hızlı rehberini ve sanallaştırılmış (`FlatList`) 100 tür ansiklopedisi / evcil hayvan güvenlik listesini açar. |
| **PRO (`PRO`)** | Sadeleştirilmiş abonelik ekranını açar: sırasıyla **Haftalık (`$4.99/wk`)**, **Aylık (`$19.99/mo`)**, **Yıllık (`$49.99/yr` — kart içinde `3-Day Free Trial`)**, `Satın Alımları Geri Yükle` ve yasal bağlantılar. |

---

## 2. Ekranlar, Butonlar ve Akışlar

### Ekran 1: Rafım (`ShelfScreen`)
Çok katlı ahşap raflar üzerinde kullanıcının kayıtlı bitkilerini sergileyen ana ekran.
- **Boş İlk Kurulum Rafı (`0 / 3 Free`):** İlk kurulumda demo/örnek bitki **bulunmaz**; sıcak boş ahşap raf görseliyle birlikte **`İlk Bitkini Ekle`** ve **`Kamera ile Tara`** butonları gösterilir.
- **Acil AI Bitki Doktoru Kartı**
  - **`📸 Hasta Bitki Tara` Butonu:** `Acil Bitki Doktoru (Tarama)` ekranını gömülü kamera vizörüyle açar.
- **Ahşap Raf Bölümü (`My Wooden Shelf`)**
  - **Ücretsiz Kota Rozeti (`X / 3 Free` veya `PRO Unlimited`):** Mevcut raf kapasitesini gösterir.
  - **`+ Ekle` Butonu:** Ücretsiz kullanıcıda 3 bitki doluysa `Ücretsiz Raf Limiti Doldu (3/3)` kilit penceresini açar; yer varsa `Ekleme Eylem Penceresi`'ni açar.
  - **Raftaki Bitki Saksısı (Dokunma):** Seçilen bitki için **Bitki Detay Alt Penceresini (`PlantDetailSheet`)** açar. (Gecikmiş sulamada bitki solgun/eğik görünür ve kehribar `!` rozeti taşır; Pet Mode açıksa toksik bitkilerde kırmızı/yeşil pati rozeti çıkar.)

### Pencere 1A: Bitki Detay Alt Penceresi (`PlantDetailSheet`)
- **`Bugün Sulandı` Ana Butonu:** Son sulama tarihini bugüne günceller, sulama geçmişine kayıt ekler, titreşim (haptic) + bildirim (toast) verir ve raf/bakım ekranlarını anında yeniler.
- **Saksı Rengi Seçici (6 Seramik Renk):** Raftaki bitkinin saksı rengini anında günceller; hem detay önizlemesine hem ahşap rafa canlı yansır ve cihazda kalıcı saklanır.
- **Evcil Hayvan Güvenlik Kartı (`Kilidi Aç / Kontrol Et`):** İlk ücretsiz hakta (`1 Free`) türün kedi/köpek toksisite durumunu ve açıklamasını açıp kalıcı kaydeder. Hak kullanıldıysa ve PRO değilse PRO kilidine yönlendirir.
- **Aktif 3 Adımlı Kurtarma Listesi (Varsa):** Her kurtarma adımının onay kutusu tamamlanabilir (2. ve 3. adımlar PRO).
- **3 Günlük Kontrol Tamamla Butonu (Varsa):** Takip hatırlatmasını tamamlandı olarak işaretler.
- **`Raftan Kaldır` Butonu:** Onay sonrası bitkiyi raftan ve bakım planından siler.

### Ekran 2: Merkez `+` Eylem Penceresi (`AddActionSheet`)
- **`Bitkiyi Tara & Tanımla` Kartı:** Kamerayı doğrudan `identify` (Bitki Tanımlama & Bakım Rehberi) modunda açar.
- **`100 Bitki & Çiçekten Seç` Kartı:** `100 Tür Kataloğu` ekranını açar.

### Ekran 3: Çift Modlu Gömülü Kamera Tarama (`ScanScreen`)
Canlı kamera görüntüsü (`expo-camera` `CameraView`) tam ekran arkaya taşmadan **yalnızca ortadaki yuvarlatılmış vizör kutusunun içinde** (`overflow: 'hidden'`, köşe kılavuz çizgileri ve tarama ışığıyla) çalışır. İzin reddedilirse veya cihazda kamera kullanılamazsa aynı kutu içinde izin/ayarlar kartı ve **Galeri** seçeneği gösterilir.
1. **Teşhis Modu (`diagnose` — Ana Sayfa "Hasta Bitki Tara" butonundan):**
   - Hastalık, zararlı, sulama ve ışık sorunlarını tespit etmeye odaklanır.
   - **Zorunlu 2 Dokunuş Doğrulama** (`Toprak` + `Işık`) → **Teşhis Raporu** (Aciliyet, 3 adımlı kurtarma planı, pet güvenliği, 3 günlük kontrol hatırlatması, `Rafıma Kaydet`).
2. **Tanımlama Modu (`identify` — Merkez `+` butonundan):**
   - Fotoğrafı çekilen bitkinin **türünü**, **Latince adını**, **nasıl bakılacağını**, **ne kadar sulanması gerektiğini**, ideal ışık/toprak/nem bilgilerini ve evcil hayvan güvenliğini (`1 Free` kuralına uygun) gösterir.
   - Altında normal bitki ekleme ekranıyla birebir aynı ortak kurulum bileşeni (`PlantSetupControls`) yer alır: **Takma Ad**, **Oda & Konum**, **Saksı Rengi**, **Mevcut Toprak**, **Mevcut Işık** ve **Canlı Akıllı Öneri Kartı**.

### Ekran 4: Akıllı Bitki Ekleme — 100 Tür Kataloğu (`CatalogScreen`)
- **Arama Çubuğu (150ms debounced):** İngilizce, Türkçe, İspanyolca, Almanca ortak adlar, Latince botanik ad ve etiketler üzerinden Türkçe karakter duyarsız arama.
- **Filtre Sekmeleri:** `Tümü (100)` | `🌿 Bitkiler (50)` | `🌸 Çiçekler (50)`.
- **Özel Bitki Ekleme Kartı:** Katalogda olmayan bir bitki adını akıllı varsayılanlarla ekleme.
- **Sanallaştırılmış 2 Sütunlu Grid (`FlatList` + `React.memo` kartlar):** Hızlı kaydırma ve düşük bellek kullanımı.

### Ekran 5: Bitki Kurulum ve Canlı Öneri Ekranı (`PlantSetupScreen`)
- **Ortak Kurulum Bileşeni (`PlantSetupControls`):** Takma ad, Oda & Konum (7 konum), Saksı Rengi (6 seramik renk), Mevcut Toprak, Mevcut Işık ve **Canlı Akıllı Öneri Kartı** (Toprak + Işık dengesine göre gerçek zamanlı kök çürüklüğü/güneş yanığı/optimal uyarısı).
- **`Rafıma Kaydet` Butonu:** Ücretsiz kullanıcıda 3/3 sınırı dolduysa limit penceresini açar.

### Ekran 6: Bakım Takvimi (`CareScreen`)
- **Günlük Özet Kartı & İlerleme Çubuğu:** `0` görev tamamlandığında boş (`0%`), tamamlandıkça oranlı dolu.
- **3 Günlük Kurtarma Kontrolleri** ve **Sulama Takvimi Listesi** (onay kutusuyla anında sulama).

### Ekran 7: 100 Tür Rehberi & Semptomlar (`GuideScreen`)
- **Tek Sanallaştırılmış `FlatList` Yapısı:** Sabit satır yüksekliği (`getItemLayout`), `React.memo` satır bileşeni, 150ms debounced arama, `useMemo` filtreleme ve başlık ile anında açılış ve akıcı 60fps kaydırma.
- **Açılır/Kapanır Semptom Kartları (Accordion):** *Sararan Yapraklar*, *Kahverengi Kuru Uçlar*, *İnce Ağlar / Yapışkan*, *Ani Sarkma*.
- **Yerelleştirilmiş Bakım Özeti & Evcil Hayvan Rozeti (`🐾 1 Free` / `🐾 PRO 🔒` / `Güvenli` / `Toksik`).**

### Ekran 8: Sadeleştirilmiş PRO Ödeme Duvarı (`ProScreen`)
Ekstra karşılaştırma tablosu, ayrı deneme anahtarı ve geliştirici/demo kutuları **kaldırılmıştır**; yüksek dönüşümlü sade düzen:
1. **Haftalık (`Weekly`)** — `$4.99/wk`
2. **Aylık (`Monthly`)** — `$19.99/mo`
3. **Yıllık (`Yearly`)** — `$49.99/yr` (en belirgin fiyat; kartın **içinde** `3-DAY FREE TRIAL` rozeti + `BEST VALUE` + `$4.17/mo`)
- **Doğrudan App Store / Google Play Aboneliği:** RevenueCat üzerinden mağaza ödeme sayfasını açar.
- **`Satın Alımları Geri Yükle`** ve tıklanabilir **Gizlilik Politikası** (`https://sites.google.com/view/savemyplants/home-page`) ile **Kullanım Şartları (Apple EULA)** (`https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`) bağlantıları her zaman görünürdür.

---

## 3. Teknik Mimari ve App Store / EAS Hazırlığı
- **CNG / Prebuild Uyumluluğu:** `.gitignore` içinde `ios/`, `android/` ve `Podfile.lock` yer alır. EAS Build temiz pod kurulumu yapar.
- **Bildirim & Kamera Eklentileri:** `plugins/withLocalNotificationsOnly.js` (`app.json` plugins dizisinde ilk sırada) gereksiz `aps-environment` push entitlement kaydını temizler. `expo-camera` mikrofon izni kapalı (`microphonePermission: false`, `recordAudioAndroid: false`) olarak yapılandırılmıştır.
- **iOS Gizlilik & Yapılandırma:** `bundleIdentifier: "com.savemyplants.app"`, `ios.config.usesNonExemptEncryption: false`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `supportsTablet: false`, `privacyManifests` (`UserDefaults` CA92.1).
- **Kalıcı Depolama:** `AsyncStorage` + Zustand `persist` (`save-my-plants-store-v2`).
- **Ortam Değişkenleri:** `EXPO_PUBLIC_GEMINI_API_KEY`, `EXPO_PUBLIC_RC_IOS_KEY` (yedek: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`), `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`. Gizli anahtarlar, `.p8` dosyaları veya `EXPO_TOKEN` kesinlikle Git'e yazılmaz.
