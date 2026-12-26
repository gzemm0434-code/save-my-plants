# Save My Plants — Ürün ve Ekran Planı

**Save My Plants**, ev bitkisi sahipleri için geliştirilmiş **"Acil Bitki Doktoru + Sıcak Dijital Bitki Rafı"** mobil uygulamasıdır (Expo / React Native + TypeScript, Android & iOS uyumlu).

> **Tasarım Dili:** Sıcak keten arka plan (`#FAF8F3`), derin botanik orman yeşili (`#2D5A3F`), adaçayı tonları (`#7FA88B` / `#E7F0EA`), ahşap raf dokusu (`#D4A373` / `#A9744F`), terakota (`#C86D51`), yumuşak kehribar uyarıları ve yüksek kontrastlı koyu kömür tipografi (`#1F2922`). Başlıklarda editoryal serif (`Playfair Display`), arayüz metinlerinde modern sans-serif (`Plus Jakarta Sans`) kullanılır.

---

## 1. Kalıcı Üst Bilgi Çubuğu (Header) ve Alt Sekme Çubuğu (Tab Bar)

### Üst Bilgi Çubuğu (Ana Sekmelerde Ortak)
| Eleman / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Save My Plants Logosu** | Uygulama markasını gösterir; `Rafım` sekmesine döner. |
| **Dil Seçici (`🌐 EN / TR / ES / DE ▾`)** | Dil seçim açılır penceresini (sheet) açar. Seçilen dil tüm ekranlarda, bitki bakım notlarında, öneri kartlarında, semptom rehberinde ve PRO ödeme duvarında anında güncellenir ve cihazda kalıcı olarak saklanır. |
| **Evcil Hayvan Modu (`🐾 Pet Mode`)** | PRO kullanıcılarda raftaki kedi/köpek için zehirli bitkileri doğrudan uyarı rozetleriyle işaretler. Ücretsiz kullanıcılarda 1 ücretsiz kontrol hakkı kullanılmadıysa bilgilendirme ve ilk incelemeyi gösterir; hak dolduğunda `Ücretsiz Evcil Hayvan Kontrolü Doldu (1/1)` kilidini açarak PRO'ya yönlendirir. |

### Alt Sekme Çubuğu (5 Öğeli Yüzen Kapsül Bar)
| Sekme / Buton | Tıklanınca Ne Olur? |
| --- | --- |
| **Rafım (`Shelf`)** | Çok katlı sıcak ahşap bitki rafını (Ana Ekran) açar. |
| **Bakım (`Care`)** | Günlük sulama görevlerini, geciken bitkileri ve 3 günlük kurtarma kontrollerini açar. Geciken görev varsa üzerinde mercan rengi bildirim noktası görünür. |
| **Merkez Yüzen `+` Butonu** | Alt eylem penceresini (`Save My Plants'e Ekle`) açar; kullanıcıya **Hasta Bitki Tara** veya **100 Türden Seç** seçeneklerini sunar. |
| **Rehber (`Guide`)** | Semptom hızlı rehberini ve aranabilir 100 tür ansiklopedisi / evcil hayvan güvenlik listesini açar. |
| **PRO (`PRO`)** | Abonelik karşılaştırmasını, 3 günlük ücretsiz deneme (yıllık plan) anahtarını, plan seçimini, ödeme akışını, Gizlilik Politikası/EULA bağlantılarını ve test için `Ücretsiz / PRO` geliştirici anahtarını açar. |

---

## 2. Ekranlar, Butonlar ve Akışlar

### Ekran 1: Rafım (`ShelfScreen`)
Çok katlı ahşap raflar üzerinde kullanıcının kayıtlı bitkilerini sergileyen ana ekran.
- **Acil AI Bitki Doktoru Kartı**
  - **`📸 Hasta Bitki Tara` Butonu:** `Acil Bitki Doktoru (Tarama)` ekranını tam ekran modal olarak açar.
- **Ahşap Raf Bölümü (`My Wooden Shelf`)**
  - **Ücretsiz Kota Rozeti (`X / 3 Free` veya `PRO Unlimited`):** Mevcut raf kapasitesini gösterir; ücretsiz kullanıcı tıklarsa bilgi/PRO yönlendirmesi açılır.
  - **`+ Ekle` Butonu:** Ücretsiz kullanıcıda 3 bitki doluysa `Ücretsiz Raf Limiti Doldu (3/3)` kilit penceresini açar; yer varsa `Ekleme Eylem Penceresi`'ni açar.
  - **Raftaki Bitki Saksısı (Dokunma):** Seçilen bitki için **Bitki Detay Alt Penceresini (`PlantDetailSheet`)** açar. (Gecikmiş sulamada bitki solgun/eğik görünür ve kehribar `!` rozeti taşır; Pet Mode açıksa toksik bitkilerde kırmızı/kehribar pati uyarı rozeti çıkar.)

### Pencere 1A: Bitki Detay Alt Penceresi (`PlantDetailSheet`)
- **`Bugün Sulandı` Ana Butonu:** Son sulama tarihini bugüne günceller, sulama geçmişine kayıt ekler, titreşim (haptic) + kutlama bildirimi (toast) verir ve raf/bakım ekranlarını anında yeniler.
- **Evcil Hayvan Güvenlik Kartı (`Kilidi Aç / Kontrol Et`):** İlk ücretsiz hakta (`1 Free`) türün kedi/köpek toksisite durumunu ve açıklamasını açıp kalıcı olarak kaydeder. Hak kullanıldıysa ve PRO değilse bulanık/kilitli görünür ve tıklanınca `Ücretsiz Evcil Hayvan Kontrolü Doldu (1/1)` penceresini açar.
- **Aktif 3 Adımlı Kurtarma Listesi (Varsa):** Her kurtarma adımının onay kutusuna tıklanınca adım tamamlandı olarak işaretlenir.
- **3 Günlük Kontrol Tamamla Butonu (Varsa):** Takip hatırlatmasını tamamlandı olarak işaretler.
- **`Raftan Kaldır` Butonu:** Onay sonrası bitkiyi raftan ve bakım planından siler.
- **`Kapat (×)` Butonu:** Alt pencereyi kapatır.

### Ekran 2: Merkez `+` Eylem Penceresi (`AddActionSheet`)
- **`Hasta Bitki / Yaprak Tara` Kartı:** `Acil Bitki Doktoru` kamera/tarama ekranını açar.
- **`100 Bitki & Çiçekten Seç` Kartı:** `100 Tür Kataloğu` ekranını açar. (Ücretsiz kullanıcı 3/3 doluysa ekleme/kaydetme aşamasında raf limiti uyarısı çıkar.)
- **Arka Plan / Tutamaç:** Pencereyi kapatır.

### Ekran 3: Acil Bitki Doktoru — AI Tarama & Teşhis (`ScanScreen`)
1. **Kamera / Vizör Adımı**
   - **`×` Kapat Butonu:** Tarama ekranını kapatır ve önceki sekmeye döner.
   - **`Galeri` Butonu:** `expo-image-picker` ile cihaz fotoğraf galerisinden yaprak/bitki fotoğrafı seçtirir.
   - **Büyük Deklanşör Butonu:** Cihaz kamerasını açıp fotoğraf çektirir (izin yoksa güvenli şekilde demo/uyarı sunar).
   - **4 Hızlı Demo Senaryosu Kartları:** API anahtarı olmadan anında test için *Sararan Yapraklar (Aşırı Sulama)*, *Kahverengi Kuru Uçlar (Güneş Yanığı / Kuru Hava)*, *İnce Ağlar / Yapışkan (Örümcek Akarı)* ve *Ani Sarkma (Susuzluk)* senaryolarını başlatır.
2. **Zorunlu 2 Dokunuşlu Doğrulama Adımı (Yanlış Teşhis Önleme)**
   - **Mevcut Toprak Durumu Butonları:** `Kuru` | `Hafif Nemli` | `Islak / Bataklık`
   - **Mevcut Işık Seviyesi Butonları:** `Az Işık` | `Aydınlık Dolaylı` | `Doğrudan Sert Güneş`
   - **`Analizi Başlat` Butonu:** İki seçim tamamlanınca aktif olur. `.env` içinde `EXPO_PUBLIC_GEMINI_API_KEY` varsa Gemini Vision API çağrısı yapar; yoksa gerçekçi çok dilli yerel analiz sonucunu üretir.
   - **`Geri` Butonu:** Vizör adımına döner.
3. **Teşhis Sonucu Adımı**
   - **Tür + Ana Sorun + Aciliyet Rozeti (`Düşük / Orta / Yüksek`):** Ücretsiz olarak görünür.
   - **Evcil Hayvan Güvenlik Rozeti:** `1 Free` kuralına uyar; kilitliyse tıklanınca PRO kilit penceresini açar.
   - **3 Adımlı Kurtarma Planı:** Ücretsiz kullanıcıda 1. adım önizlenir, tam 3 adımlı rehber kilitli kartla gösterilir; **`3 Adımlı Rehberi Aç (PRO)`** butonu PRO ekranını açar. PRO kullanıcı tüm adımları işaretleyebilir.
   - **`3 Günlük Kontrol Hatırlatması` Anahtarı:** Yerel bildirim (`expo-notifications`) planlamayı ve `Bakım` sekmesinde 3 günlük kontrol kartı oluşturmayı açıp kapatır.
   - **`Rafıma Kaydet` Butonu:** Bitkiyi teşhis ve kurtarma adımlarıyla rafa ekler (ücretsiz kullanıcıda 3/3 doluysa `Ücretsiz Raf Limiti Doldu (3/3)` penceresini açar).

### Ekran 4: Akıllı Bitki Ekleme — 100 Tür Kataloğu (`CatalogScreen`)
- **`×` Kapat Butonu:** Katalog ekranını kapatır.
- **Arama Çubuğu:** İngilizce, Türkçe, İspanyolca, Almanca ortak adlar, Latince botanik ad ve etiketler üzerinden anlık Türkçe karakter duyarsız arama yapar.
- **Filtre Sekmeleri:** `Tümü (100)` | `🌿 Bitkiler (50)` | `🌸 Çiçekler (50)` — listeyi anında filtreler.
- **Özel Bitki Ekleme Kartı (Arama sonucu yoksa veya liste sonunda):** Kullanıcının katalogda olmayan bir bitki adını yazıp AI bakım önerisiyle kurulum ekranına geçmesini sağlar.
- **Tür Kartları (2 Sütunlu Grid):** Herhangi bir türe dokunulunca sulama sıklığı, ideal ışık, ideal toprak, zorluk ve evcil hayvan güvenliği otomatik doldurularak **Bitki Kurulum Ekranı (`PlantSetupScreen`)** açılır.

### Ekran 5: Bitki Kurulum ve Canlı Öneri Ekranı (`PlantSetupScreen`)
- **`Geri` Butonu:** Kataloğa döner.
- **Takma Ad Alanı:** Opsiyonel isim (varsayılan olarak seçili tür adı).
- **Oda & Konum Seçici Butonları:** `Salon · Pencere Önü`, `Salon · Köşe`, `Yatak Odası · Komodin`, `Yatak Odası · Köşe`, `Balkon`, `Çalışma Masası`, `Banyo Rafı`.
- **Saksı Rengi Seçici Daireleri:** 6 sıcak seramik tonu; seçilen renk üstteki canlı SVG bitki önizlemesine anında yansır.
- **Mevcut Toprak Durumu (`Kuru` / `Hafif Nemli` / `Islak`) & Mevcut Işık Seviyesi (`Az` / `Dolaylı` / `Doğrudan Sert Güneş`):**
  - Seçim değiştiğinde **Canlı Akıllı Öneri Kartı** (yeşil uyumlu / kehribar dikkat / kırmızı tehlike — kök çürümesi, yaprak yanığı, susuzluk riski) anında yeniden hesaplanır.
- **Otomatik Bakım Özeti + Evcil Hayvan Kartı:** Kullanıcının manuel veri girmesi gerekmeden türün ideal profilini gösterir; toksisite açıklaması `1 Free` / PRO kuralına tabidir.
- **`Rafıma Kaydet` Butonu:** Ücretsiz kullanıcıda 3/3 sınırı dolduysa limit penceresini açar; yer varsa bitkiyi rafa kaydedip toast mesajı gösterir ve `Rafım` ekranına döner.

### Ekran 6: Bakım Takvimi (`CareScreen`)
- **Günlük Özet Kartı & İlerleme Çubuğu:** Bugünkü tamamlanan / toplam görev sayısını (`X/Y Done`) canlı gösterir.
- **3 Günlük Kurtarma Kontrolleri Bölümü:**
  - **`Kontrol Et` Butonu:** İlgili bitkinin detay ve kurtarma kontrol listesini (`PlantDetailSheet`) açar.
- **Sulama Takvimi Listesi:**
  - **Görev Onay Kutusu (Checkbox):** Dokunulunca bitkiyi bugün sulanmış olarak işaretler, üstünü çizer, ilerleme çubuğunu doldurur ve bildirim rozetini günceller.
  - **Satır Gövdesi:** İlgili bitkinin detay alt penceresini açar.

### Ekran 7: 100 Tür Rehberi & Semptomlar (`GuideScreen`)
- **Açılır/Kapanır Semptom Kartları (Accordion):**
  - *Sararan Yapraklar*, *Kahverengi Kuru Uçlar*, *İnce Ağlar / Yapışkan*, *Ani Sarkma* — tıklanınca olası nedenler, hızlı kontrol ipuçları ve **`Acil Tarama Başlat`** kısa yolu açılır.
- **Arama Çubuğu & Filtreler (`Tümü 100` / `Bitkiler 50` / `Çiçekler 50`):** Ansiklopediyi canlı filtreler.
- **Tür Satırındaki Evcil Hayvan Rozeti (`🐾 1 Free` / `🐾 PRO 🔒` / `Güvenli` / `Toksik`):**
  - İlk ücretsiz kontrol kullanılmadıysa veya PRO ise o türün kedi/köpek güvenlik detayını açar (ilk açılış ücretsiz hakkı `1/1` olarak işler).
  - Hak kullanıldıysa ve PRO değilse `Ücretsiz Evcil Hayvan Kontrolü Doldu (1/1)` kilit penceresini açar.
- **Tür Satırı Gövdesi:** Tıklanınca otomatik bakım özetini ve **`Bu Bitkiyi Rafıma Ekle`** butonunu içeren hızlı bilgi penceresini açar.

### Ekran 8: PRO Ödeme Duvarı & Üyelik (`ProScreen`)
- **Özellik Karşılaştırma Tablosu:** Ücretsiz vs PRO farkları (Raf limiti, Evcil hayvan kontrolleri, Tam Raf Pet Mode, 3 Adımlı AI Kurtarma).
- **`3 Günlük Ücretsiz Deneme (Yıllık)` Anahtarı:** Açık/kapalı durumuna göre CTA (`3 Gün Ücretsiz Dene · Sonra $29.99/yıl`) ve ödeme özetini günceller.
- **Abonelik Plan Kartları:**
  - **Yıllık Plan (`$29.99/yr` — En İyi Değer, en belirgin fiyat)**
  - **Aylık Plan (`$6.99/mo`)**
  - **Haftalık Paket (`$2.99/wk`)**
- **`Ödemeye Devam Et` Butonu:** **Ödeme Alt Penceresini (`CheckoutSheet`)** açar (Apple Pay / Google Pay / Kart arayüz simülasyonu; RevenueCat yapılandırması hazırdır). Ödeme onaylanınca PRO kilidi tüm uygulamada anında açılır.
- **`Satın Alımları Geri Yükle` Butonu:** RevenueCat adaptörü üzerinden abonelik geri yükleme akışını tetikler.
- **Yasal Bağlantılar:** Tıklanabilir `Gizlilik Politikası` (`https://sites.google.com/view/savemyplants/home-page`) ve `Kullanım Şartları (EULA)` (`https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`) bağlantıları her zaman görünürdür.
- **Aktif Üyelik Görünümü (PRO aktifken):** Mevcut plan, deneme durumu ve yönetim/iptal simülasyon butonunu gösterir.
- **Geliştirici / Demo Anahtarı (`Ücretsiz ↔ PRO`):** Test amaçlı PRO durumunu tek dokunuşla açıp kapatır; `Pet Checks` sayacını sıfırlama butonu da içerir.

### Ortak Modallar & Bildirimler
- **Ücretsiz Raf Limiti Modalı (`3/3`):** `PRO'ya Yükselt` → PRO sekmesine gider; `Şimdi Değil` → kapatır.
- **Ücretsiz Evcil Hayvan Kontrolü Doldu Modalı (`1/1`):** `PRO'ya Yükselt` → PRO sekmesine gider; `Şimdi Değil` → kapatır.
- **Yüzen Toast Bildirimi:** Sulama, raf ekleme, dil değiştirme ve hatırlatma eylemlerinde üstte kısa süreli onay mesajı gösterir.

---

## 3. Teknik Mimari ve App Store / EAS Hazırlığı
- **CNG / Prebuild Uyumluluğu:** `.gitignore` içinde `ios/` ve `android/` yer alır; manuel native klasör veya eski `Podfile.lock` tutulmaz. EAS Build her seferinde temiz pod kurulumu yapar.
- **Bildirim Eklentisi:** `plugins/withLocalNotificationsOnly.js`, yalnızca yerel zamanlanmış bildirim kullanıldığı için `expo-notifications` kaynaklı gereksiz `aps-environment` push entitlement kaydını iOS prebuild sırasında temizler.
- **iOS Gizlilik & İzinler:** `app.json` içinde `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `ITSAppUsesNonExemptEncryption: false`, `usesNonExemptEncryption: false`, `supportsTablet: false` ve `privacyManifests` (`UserDefaults` CA92.1) tanımlıdır.
- **Kalıcı Depolama:** `AsyncStorage` + Zustand `persist` katmanı (ileride `MMKV`'ye tek dosyada geçilebilir).
- **Ortam Değişkenleri:** `.env.example` dosyasında `EXPO_PUBLIC_GEMINI_API_KEY`, `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` belgelenmiştir. Gizli anahtarlar veya `EXPO_TOKEN` kesinlikle Git'e yazılmaz.
