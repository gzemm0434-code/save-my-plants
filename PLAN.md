# Save My Plants — Ürün ve Ekran Planı

**Save My Plants**, ev bitkisi sahipleri için geliştirilmiş **"Acil Bitki Doktoru + Sıcak Dijital Bitki Rafı"** mobil uygulamasıdır (Expo / React Native + TypeScript, Android & iOS uyumlu).

> **Tasarım Dili:** Sıcak keten arka plan (`#FAF8F3`), derin botanik orman yeşili (`#2D5A3F`), adaçayı tonları (`#7FA88B` / `#E7F0EA`), ahşap raf dokusu (`#D4A373` / `#A9744F`), terakota (`#C86D51`), yumuşak kehribar uyarıları ve yüksek kontrastlı koyu kömür tipografi (`#1F2922`). Başlıklarda editoryal serif (`Playfair Display`), arayüz metinlerinde modern sans-serif (`Plus Jakarta Sans`) kullanılır.

---

## 1. İlk Açılış (Welcome) ve Kalıcı Navigasyon

### Ekran 0: 2 Adımlı Karşılama & İlk Bitki Ekleme (`WelcomeScreen`)
İlk kurulumda açılır (`hasCompletedOnboarding` yerelde kalıcıdır; geri dönen kullanıcılar doğrudan rafına geçer).
- **Adım 1 — Hoş Geldin:** Dil seçici (`EN / TR / ES / DE`), yeni Save My Plants logosu (`#0A3C27` koyu orman yeşili arka plan, kalp yapraklı terakota saksı), tek satırlık değer önerisi, sıcak ahşap raf görseli ve **`Başlayalım (Get Started)`** butonu.
- **Adım 2 — Zorunlu İlk Bitki Tanımlama:** Kullanıcı `"Şimdilik atla"` olmadan ilk bitkisini kendi tanımlayarak rafa giriş yapar:
  - **`AI Kamera ile Tara`:** Kamerayı `identify` modunda açar; tür + hastalık/sorun taraması yapar, bitki dışı nesne reddetme kuralına uyar. İlk bitki kaydedildiğinde otomatik olarak `Rafım` ekranına geçer.
  - **`100 Bitki & Çiçekten Seç`:** Katalog → konum & canlı toprak/ışık önerisi ekranını açar; kaydedilince `Rafım` ekranına geçer.

### Üst Bilgi Çubuğu (Ana Sekmelerde Ortak — `AppHeader`)
Geniş Safe Area üst boşluğu, ferah yatay boşluk (`paddingHorizontal: 20`) ve `EN / TR / ES / DE` için kısaltılmış taşmasız rozetlerle küçük/büyük tüm telefonlarda rahat okunur:
| Eleman / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Save My Plants Logosu** | Yeni uygulama logosunu gösterir; `Rafım` sekmesine döner. |
| **Dil Seçici (`🌐 EN / TR / ES / DE ▾`)** | Dil seçim açılır penceresini (sheet) açar. Seçilen dil tüm ekranlarda, bitki bakım notlarında, öneri kartlarında, semptom rehberinde, AI Vision çıktılarında ve PRO ekranında anında güncellenir ve kalıcı saklanır. |
| **Evcil Hayvan Modu (`🐾 1 Ücretsiz / Pets / ON`)** | PRO kullanıcılarda raftaki kedi/köpek için zehirli bitkileri doğrudan uyarı rozetleriyle işaretler. Ücretsiz kullanıcılarda 1 ücretsiz kontrol hakkı kullanılmadıysa bilgilendirme gösterir; hak dolduğunda PRO kilidine yönlendirir. |

### Alt Sekme Çubuğu (5 Öğeli Yüzen Kapsül Bar)
| Sekme / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Rafım (`Shelf`)** | Çok katlı sıcak ahşap bitki rafını (Ana Ekran) açar. |
| **Bakım (`Care`)** | Etkileşimli aylık bakım takvimini, günlük sulama görevlerini, geciken bitkileri ve 3 günlük kurtarma kontrollerini açar. Geciken görev varsa üzerinde mercan rengi bildirim noktası görünür. |
| **Merkez Yüzen `+` Butonu** | Alt eylem penceresini (`Save My Plants'e Ekle`) açar; kullanıcıya **Bitkiyi Tara & Tanımla** veya **100 Türden Seç** seçeneklerini sunar. |
| **Rehber (`Guide`)** | Semptom hızlı rehberini ve sanallaştırılmış (`FlatList`) 100 tür ansiklopedisi / evcil hayvan güvenlik listesini açar. |
| **PRO (`PRO`)** | Sadeleştirilmiş abonelik ekranını açar: sırasıyla **Haftalık (`$4.99/wk`)**, **Aylık (`$19.99/mo`)**, **Yıllık (`$49.99/yr` — kart içinde `3-Day Free Trial`)**, `Satın Alımları Geri Yükle` ve yasal bağlantılar. |

---

## 2. Ekranlar, Butonlar ve Akışlar

### Ekran 1: Rafım (`ShelfScreen`)
Çok katlı ahşap raflar üzerinde kullanıcının kayıtlı bitkilerini sergileyen ana ekran.
- **Boş İlk Kurulum Rafı (`0 / 3 Free`):** İlk kurulumda demo/örnek bitki **bulunmaz** (tüm bitkileri kullanıcı silerse boş ahşap raf görseliyle **`İlk Bitkiyi Ekle`** ve **`Kamerayla Tara`** butonları gösterilir).
- **Acil AI Bitki Doktoru Kartı**
  - **`📸 Hasta Bitki Tara` Butonu:** `Acil Bitki Doktoru (Tarama)` ekranını gömülü kamera vizörüyle açar.
- **Ahşap Raf Bölümü (`My Wooden Shelf`)**
  - **Ücretsiz Kota Rozeti (`X / 3 Free` veya `PRO Unlimited`):** Mevcut raf kapasitesini gösterir.
  - **`+ Ekle` Butonu:** Ücretsiz kullanıcıda 3 bitki doluysa `Ücretsiz Raf Limiti Doldu (3/3)` kilit penceresini açar; yer varsa `Ekleme Eylem Penceresi`'ni açar.
  - **Gerçek Bitki Fotoğrafı + Saksı Görseli:** Çekilen/seçilen bitki fotoğrafı varsa (`photoUri`, kalıcı JPEG thumbnail) rafta küçük tik/durum rozetinin hemen sağında sergilenir; saksı rengi değişikliği de rafta canlı görünmeye devam eder.
  - **Raftaki Bitki Saksısı (Dokunma):** Seçilen bitki için **Bitki Detay Alt Penceresini (`PlantDetailSheet`)** açar. AI tarafından tanımlanan katalog dışı türler de kendi bakım ve pet güvenliği verileriyle (`aiCareProfile`) görünür.

### Pencere 1A: Bitki Detay Alt Penceresi (`PlantDetailSheet`)
- **`Bugün Sulandı` Ana Butonu (Günde En Fazla 1 Kez):** Son sulama tarihini bugüne günceller, sulama geçmişine kayıt ekler, titreşim (haptic) + bildirim (toast) verir. Aynı gün içinde tekrar basılması hem arayüzde (`disabled`) hem store katmanında (`markWateredToday` → `false`) engellenir.
- **Saksı Rengi Seçici (6 Seramik Renk):** Raftaki bitkinin saksı rengini anında günceller; hem detay önizlemesine hem ahşap rafa canlı yansır ve cihazda kalıcı saklanır.
- **Gerçek Fotoğraf Önizlemesi:** Çekilen/seçilen fotoğraf varsa üst kahraman kartında gösterilir.
- **Evcil Hayvan Güvenlik Kartı (`Kilidi Aç / Kontrol Et`):** İlk ücretsiz hakta (`1 Free`) türün kedi/köpek toksisite durumunu ve açıklamasını açıp kalıcı kaydeder (katalog dışı her AI bitkisi benzersiz `petCheckKey` alır). Hak kullanıldıysa ve PRO değilse PRO kilidine yönlendirir.
- **Aktif 3 Adımlı Kurtarma Listesi (Varsa):** Her kurtarma adımının onay kutusu tamamlanabilir (2. ve 3. adımlar PRO).
- **3 Günlük Kontrol Tamamla Butonu (Varsa):** Takip hatırlatmasını tamamlandı olarak işaretler.
- **`Raftan Kaldır` Butonu:** Onay sonrası bitkiyi raftan ve bakım planından siler.

### Ekran 2: Merkez `+` Eylem Penceresi (`AddActionSheet`)
- **`Bitkiyi Tara & Tanımla` Kartı:** Kamerayı doğrudan `identify` (Bitki Tanımlama, Bakım & Sağlık Kontrolü) modunda açar.
- **`100 Bitki & Çiçekten Seç` Kartı:** `100 Tür Kataloğu` ekranını açar.

### Ekran 3: Cloudflare Proxy AI & Gömülü Kamera Tarama (`ScanScreen`)
Canlı kamera görüntüsü (`expo-camera` `CameraView`) tam ekran arkaya taşmadan **yalnızca ortadaki yuvarlatılmış vizör kutusunun içinde** (`overflow: 'hidden'`, köşe kılavuz çizgileri ve tarama ışığıyla) çalışır. İzin reddedilirse veya cihazda kamera kullanılamazsa aynı kutu içinde izin/ayarlar kartı ve **Galeri** seçeneği gösterilir. Görseller `expo-image-manipulator` ile küçültülüp sıkıştırıldıktan sonra yalnızca `EXPO_PUBLIC_AI_PROXY_URL` (`savemyplant-ai-proxy` Cloudflare Worker) adresine gönderilir; istemci kodunda hiçbir gizli AI anahtarı bulunmaz.
- **Katı Bitki Dışı / Bulanık Görsel Reddetme (`status: "UNCLEAR"`, `confidence < 0.55`):** Fotoğrafta net bir bitki/çiçek/yaprak yoksa (klavye, masa, yüz, evcil hayvan, boş/karanlık/bulanık/saçma kare) Worker `status: "UNCLEAR"` döndürür; tarama **reddedilir**, sonuç ekranına geçilmez, tür uydurulmaz, **ücretsiz tarama veya pet kontrol hakkı düşülmez** ve kutu içinde `Tekrar Çek` / `Galeri` seçenekleriyle yerelleştirilmiş uyarı kartı gösterilir.
- **Güvenli Hata, Timeout & İptal (`AbortController`):** Proxy adresi eksikse, 429/413/5xx dönerse, internet yoksa, zaman aşımı veya geçersiz JSON oluşursa uygulama çökmez; `Tekrar Dene` / `Tekrar Çek` / `Galeri` / `100 Türden Seç` seçenekleri sunulur.
- **Dil Duyarlı AI Çıktısı:** Aktif uygulama dili (`en / tr / es / de`) her zaman proxy isteğine eklenir.
1. **Teşhis Modu (`diagnose` — Ana Sayfa "Hasta Bitki Tara" butonundan):**
   - **Zorunlu 2 Dokunuş Doğrulama** (`Toprak` + `Işık`) → **Teşhis Raporu** (`overwatering`, `underwatering`, `sunburn`, `fungal_spot`, `spider_mites`, `low_light_stress`, `nutrient_deficiency`, aciliyet, `petSafe` + kedi/köpek toksisitesi, 3 adımlı kurtarma planı, 3 günlük kontrol hatırlatması). Kaydederken kalıcı thumbnail (`createThumbnailDataUri`) saklanır.
2. **Tanımlama & Sağlık Kontrolü Modu (`identify` — Merkez `+` ve Onboarding Adım 2'den):**
   - Yaygın ad, Latince ad, kategori (`Bitki / Çiçek`), sulama sıklığı, ideal ışık/toprak/nem, zorluk, bakım ipucu, kedi/köpek güvenliği **ve görünür hastalık/zararlı/stres kontrolünü (`hasIssue`, `issueKey`, `issueTitle`, `urgency`, `healthSummary`, `rescueSteps`)** birlikte döndürür.
   - Sorun tespit edilirse `Sağlık Kontrolü` kartında uyarı + 3 adımlı kurtarma planı (2-3. adımlar PRO) ve 3 günlük kontrol hatırlatması gösterilir; sağlıklıysa yeşil onay kartı çıkar. Altındaki `PlantSetupControls` bileşenini bu AI verileriyle doldurur ve kaydederken kalıcı thumbnail saklar.

### Ekran 4: Akıllı Bitki Ekleme — 100 Tür Kataloğu (`CatalogScreen`)
- **Arama Çubuğu (150ms debounced):** İngilizce, Türkçe, İspanyolca, Almanca ortak adlar, Latince botanik ad ve etiketler üzerinden Türkçe karakter duyarsız arama.
- **Filtre Sekmeleri:** `Tümü (100)` | `🌿 Bitkiler (50)` | `🌸 Çiçekler (50)`.
- **Özel Bitki Ekleme Kartı:** Katalogda olmayan bir bitki adını akıllı varsayılanlarla ekleme.
- **Sanallaştırılmış 2 Sütunlu Grid (`FlatList` + `React.memo` kartlar):** Hızlı kaydırma ve düşük bellek kullanımı.

### Ekran 5: Bitki Kurulum ve Canlı Öneri Ekranı (`PlantSetupScreen`)
- **Ortak Kurulum Bileşeni (`PlantSetupControls`):** Takma ad, Oda & Konum (7 konum), Saksı Rengi (6 seramik renk), Mevcut Toprak, Mevcut Işık ve **Canlı Akıllı Öneri Kartı** (hem katalog türleri hem `aiCareProfile` ile çalışır).
- **`Rafıma Kaydet` Butonu:** Ücretsiz kullanıcıda 3/3 sınırı dolduysa limit penceresini açar.

### Ekran 6: Bakım Takvimi (`CareScreen`)
- **Günlük Özet Kartı & İlerleme Çubuğu:** `0` görev tamamlandığında boş (`0%`), tamamlandıkça oranlı dolu.
- **Etkileşimli Aylık Bakım Takvimi:** Önceki/sonraki ay geçişi, `Bugün` kısayolu, sulama günleri (mavi nokta), gecikenler (kehribar), sulananlar (adaçayı) ve 3 günlük kontroller (terakota). Bir güne dokunulduğunda o günün görevleri listelenir.
- **3 Günlük Kurtarma Kontrolleri** ve **Sulama Takvimi Listesi:** Küçük tik kutusunun **hemen sağında** bitkinin gerçek hayattan fotoğrafı (`photoUri`) yer alır; onay kutusu aynı gün içinde ikinci kez basılmaya karşı kilitlidir.

### Ekran 7: 100 Tür Rehberi & Semptomlar (`GuideScreen`)
- **Tek Sanallaştırılmış `FlatList` Yapısı:** Sabit satır yüksekliği (`76px`, `getItemLayout`), `React.memo` satır bileşeni, 150ms debounced arama, `useMemo` filtreleme ve başlık ile anında açılış ve akıcı 60fps kaydırma.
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
- **Yeni Uygulama İkonu & Splash:** `assets/icon.png` (1024×1024 RGB PNG), `assets/adaptive-icon.png` (%72 güvenli alan dolgulu), `assets/splash-icon.png`, `assets/favicon.png`, `assets/brand-logo.png` — arka plan rengi `#0A3C27`.
- **CNG / Prebuild Uyumluluğu:** `.gitignore` içinde `ios/`, `android/` ve `Podfile.lock` yer alır. EAS Build temiz pod kurulumu yapar.
- **Bildirim & Kamera Eklentileri:** `plugins/withLocalNotificationsOnly.js` (`app.json` plugins dizisinde ilk sırada) gereksiz `aps-environment` push entitlement kaydını temizler. `expo-camera` mikrofon izni kapalı (`microphonePermission: false`, `recordAudioAndroid: false`) olarak yapılandırılmıştır.
- **iOS Gizlilik & Yapılandırma:** `bundleIdentifier: "com.savemyplants.app"`, `ios.config.usesNonExemptEncryption: false`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `supportsTablet: false`, `privacyManifests` (`UserDefaults` CA92.1).
- **Kalıcı Depolama:** `AsyncStorage` + Zustand `persist` (`save-my-plants-store-v2`).
- **Ortam Değişkenleri:** `.env.example` içinde yalnızca `EXPO_PUBLIC_AI_PROXY_URL` bulunur. Gizli API anahtarı (`GEMINI_API_KEY`) yalnızca Cloudflare Worker (`cloudflare/savemyplant-ai-proxy.js`) panelinde Secret olarak tanımlanır. RevenueCat public SDK anahtarları (`EXPO_PUBLIC_RC_IOS_KEY` / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`) `expo.dev` üzerinden ayrıca yönetilir.
