# Laporan Praktikum Week 14: Deployment & Monitoring

**Nama:** MOKHAMAD RIZKI HADIONO SINGGIH
**NIM:** 244107020198
**Kelas:** TI-3G, Pemrograman Mobile
**Program Studi:** D-IV Teknik Informatika
**Jurusan:** Teknologi Informasi, Politeknik Negeri Malang
**Tanggal:** 29 November 2026

---

## 1. Tujuan Praktikum

1. Menyiapkan kandidat rilis beta dengan versi, build number, commit, dan
   artefak yang dapat ditelusuri.
2. Mendistribusikan build beta ke penguji melalui kanal yang resmi.
3. Memasang Crashlytics untuk menangkap error fatal dan non-fatal.
4. Mengirim satu event Analytics non-sensitif dan membuktikan penerimaannya.
5. Menyusun laporan rilis berisi bukti, temuan, dampak, keputusan, dan langkah
   berikutnya, tanpa mengarang bukti yang tidak dimiliki.

---

## 2. Objek Praktikum

Proyek yang dipakai adalah aplikasi catatan dari Week 13, disalin ke folder
`_14_week_14_deployment_monitoring` dengan nama package
`week14_deployment_monitoring`.

| Aspek | Sebelum (Week 13) | Sesudah (Week 14) |
| :--- | :--- | :--- |
| Nama package | `week13_ci_cd_automation` | `week14_deployment_monitoring` |
| applicationId | `com.example.week13_ci_cd_automation` | `com.example.week14_deployment_monitoring` |
| Versi | `1.1.0+2` | `1.2.0+3` |
| Jumlah test | 97 | 137 |
| Firebase | belum ada | `firebase_core`, `firebase_crashlytics`, `firebase_analytics` |
| Penanganan error | tidak ada | `FlutterError.onError`, `PlatformDispatcher.onError` |
| Analytics | tidak ada | dua event, satu di antaranya khusus build verifikasi |
| Kanal distribusi | artefak GitHub Actions | Firebase App Distribution |
| Workflow | `flutter-ci.yml` | ditambah `beta-release.yml` (manual) |

Proyek ini dipilih karena pada Week 13 sudah memiliki pipeline yang menjaga
mutu kode. Week 14 melanjutkan pekerjaan itu ke arah yang berbeda: kode yang
sudah lulus gate masih belum tentu layak diserahkan, dan laporan ini menguji
perbedaan antara keduanya.

---

## 3. Landasan Teori

### 3.1 Rilis beta dan kanal distribusi

Rilis beta adalah build yang diserahkan kepada kelompok penguji terbatas
sebelum dijangkau pengguna umum. Tujuannya bukan menambah fitur, melainkan
mengumpulkan bukti dari pemakaian nyata sebelum keputusan rilis diambil.

Ada dua kanal yang biasa dipakai:

| Kanal | Syarat | Kelebihan | Kekurangan |
| :--- | :--- | :--- | :--- |
| Play Console internal testing | AAB dengan sertifikat rilis, akun developer | Dipercaya Play Store, pembaruan otomatis | Menuntut signing produksi dan peninjauan akun |
| Firebase App Distribution | APK atau AAB, proyek Firebase | Dapat dipakai tanpa sertifikat produksi, undangan per alamat surel | Penguji harus memasang dari tautan, tidak lewat Play Store |

Praktikum ini memakai kanal kedua. Alasannya bukan kemudahan, melainkan karena
syarat kanal pertama belum terpenuhi: artefak masih ditandatangani sertifikat
debug. Memaksakan kanal pertama akan berhenti di penolakan unggahan.

### 3.2 Error fatal dan non-fatal

Crashlytics membedakan dua jenis kegagalan:

| Jenis | Ciri | Contoh |
| :--- | :--- | :--- |
| Fatal | Proses aplikasi berhenti | Kegagalan build widget yang tidak tertangani |
| Non-fatal | Kesalahan tertangani, aplikasi tetap berjalan | Permintaan jaringan gagal yang ditangkap `try/catch` |

Non-fatal justru lebih sering terjadi pada pemakaian nyata, dan lebih mudah
hilang dari perhatian karena pengguna tidak melihat apa pun. Keduanya perlu
dikirim, tetapi hanya yang fatal menghentikan sesi.

### 3.3 Crashlytics dan Analytics menjawab pertanyaan berbeda

Keduanya sering disebut bersamaan sebagai "monitoring", padahal yang dijawab
berbeda:

| Pertanyaan | Alat |
| :--- | :--- |
| Apakah aplikasi rusak, dan di mana? | Crashlytics |
| Apakah penguji benar-benar memakai fitur ini? | Analytics |
| Apakah rilis sampai ke perangkat penguji? | App Distribution |

Karena itu praktikum ini memakai ketiganya, dan tidak menyimpulkan salah satu
dari yang lain. Analytics yang hidup tidak membuktikan aplikasi bebas crash,
dan Crashlytics yang sunyi tidak membuktikan fitur dipakai.

### 3.4 Data minimal dalam telemetry

Prinsip yang dipakai: kirim yang dibutuhkan untuk mengevaluasi rilis, jangan
kirim yang dapat mengenali orang. Dua aturan turunannya:

1. Isi yang diketik pengguna tidak pernah dikirim. Teks umpan balik disimpan di
   perangkat, dan yang dikirim hanya kelompok panjangnya.
2. Nilai yang dikirim berupa konstanta atau kategori, bukan nilai bebas. Nama
   layar ditulis di kode, bukan diambil dari judul catatan pengguna.

Prinsip ini tidak cukup ditulis, karena janji privasi mudah diucapkan. Karena
itu ada test yang memeriksa bahwa teks yang diketik tidak muncul di parameter
event, dan ada pemeriksaan log yang mencari kata dari teks uji.

### 3.5 Mengapa build verifikasi dipisah dari build beta

Untuk membuktikan Crashlytics dan Analytics menerima data, dibutuhkan tombol
yang memicu error dan event secara sengaja. Tombol seperti itu tidak boleh
sampai ke tangan penguji.

Dua cara menyelesaikannya:

| Cara | Masalah |
| :--- | :--- |
| Sembunyikan tombol pada build beta | Rute masih dapat dibuka lewat deep link. Kode tetap ada di biner |
| Jangan daftarkan rute sama sekali pada build beta | Kode benar-benar tidak ikut, dan dapat dibuktikan dari isi biner |

Cara kedua yang dipakai, dan buktinya diperiksa pada tingkat `libapp.so`,
bukan pada tampilan layar.

---

## 4. Persiapan Proyek

### 4.1 Penyalinan dan penamaan ulang

Folder Week 13 disalin ke `_14_week_14_deployment_monitoring`, tanpa
menyertakan `build/`, `.dart_tool/`, `coverage/`, `.gradle/`, dan `ephemeral/`.
Nama package diubah di seluruh berkas:

| Berkas | Yang diubah |
| :--- | :--- |
| `pubspec.yaml` | `name`, `description`, `version` |
| Seluruh `lib/`, `test/`, `integration_test/` | `import` |
| `android/app/build.gradle.kts` | `namespace`, `applicationId` |
| `android/app/src/main/kotlin/...` | path paket dan `package` di `MainActivity.kt` |

### 4.2 Versi

```yaml
version: 1.2.0+3
```

Minor naik dari `1.1.0` karena Week 14 menambah kemampuan baru berupa telemetry
dan kanal distribusi. Build number naik dari `2` ke `3` karena ini unggahan
baru.

Versi tertulis di dua tempat: `pubspec.yaml` dan `lib/core/app_info.dart`.
Keduanya dibandingkan otomatis oleh `tool/release/collect.mjs`, yang berhenti
bila berbeda. Tanpa pemeriksaan itu, angka di laporan dan angka di aplikasi
dapat menyimpang tanpa ada yang menyadari.

### 4.3 Proyek Firebase

Aplikasi disambungkan ke proyek Firebase yang sudah ada, yaitu
`campus-notify-4a9ca` dari Week 6, bukan proyek baru. Alasannya praktis: satu
proyek sudah cukup untuk seluruh praktikum, dan membuat proyek baru untuk setiap
minggu akan menyisakan proyek menganggur yang tetap dihitung pada kuota.

| Hal | Nilai |
| :--- | :--- |
| Nama proyek | Campus Notify |
| Project ID | `campus-notify-4a9ca` |
| Project number | `1000454076185` |
| App ID Week 14 | `1:1000454076185:android:d3a70dc1027e4d6bbaf788` |
| Package | `com.example.week14_deployment_monitoring` |

Satu berkas `google-services.json` memuat dua aplikasi Android: aplikasi Week 6
(`com.example.campus_notify`) dan aplikasi Week 14. Firebase mendukung hal itu,
dan aplikasi yang dipakai ditentukan oleh `package_name` yang cocok.

### 4.4 Keputusan menyimpan `google-services.json`

Berkas ini masuk repository. Alasannya, isinya bukan rahasia dalam arti yang
sebenarnya:

| Isi berkas | Sifat |
| :--- | :--- |
| `mobilesdk_app_id`, `project_id`, `project_number` | Pengenal, bukan kredensial |
| API key Android | Dibatasi oleh nama package dan sidik jari sertifikat |
| `client_info`, `services` | Konfigurasi SDK |

API key itu memang dirancang untuk ikut ke dalam aplikasi, sehingga siapa pun
yang memasang aplikasi dapat membacanya. Yang membatasi penyalahgunaannya
adalah pembatasan package dan SHA-1 di Google Cloud Console, bukan kerahasiaan
berkasnya. Menyembunyikannya di repository tidak menambah keamanan, tetapi
membuat build tidak dapat diulang oleh orang lain.

Konsekuensi yang diakui: selama App Check belum aktif, siapa pun yang memegang
berkas ini dapat mengirim event ke proyek yang sama dari aplikasi lain. Itu
tercatat sebagai pekerjaan lanjutan, bukan sebagai hal yang sudah tertutup.

### 4.5 Dependensi

```yaml
firebase_core: ^5.2.0
firebase_crashlytics: ^6.1.0
firebase_analytics: ^13.1.0
```

Ketiganya ditambahkan sekaligus karena Crashlytics dan Analytics sama-sama
memerlukan `firebase_core` yang sudah diinisialisasi. Versi SDK Crashlytics
yang benar-benar terpasang pada build ini adalah `21.1.0`, terbaca dari log
`Initializing Firebase Crashlytics 21.1.0`.

### 4.6 Workflow rilis beta

Workflow baru `.github/workflows/beta-release.yml` berbeda dari `flutter-ci.yml`
dalam satu hal penting: ia **tidak** berjalan pada setiap push, hanya lewat
`workflow_dispatch`. Alasannya, artefak rilis hanya boleh dibuat pada commit
yang sengaja dipilih, bukan pada setiap commit percobaan.

| Aspek | `flutter-ci.yml` | `beta-release.yml` |
| :--- | :--- | :--- |
| Pemicu | push dan pull request | manual |
| Gate | selalu | dapat dilewati lewat input, tercatat di halaman run |
| Artefak | APK dan AAB, simpan 7 hari | APK dan AAB, simpan 14 hari |
| Unggah ke App Distribution | tidak | tidak, dilakukan manual dari mesin pengembang |

Unggahan tidak dimasukkan ke workflow karena memerlukan token rahasia. Pilihan
itu dibahas di bagian 7.1.

---

## 5. Membangun Lapisan Telemetry

### 5.1 Masalah yang harus diselesaikan lebih dulu

Memanggil `FirebaseAnalytics.instance` langsung dari widget menimbulkan dua
masalah yang tidak terlihat sampai diuji:

1. **Widget test berjalan tanpa Firebase.** Setiap test yang menyentuh layar
   dengan event akan gagal karena tidak ada `Firebase.initializeApp`.
2. **Telemetry dapat menghentikan aplikasi.** Bila Play Services tidak ada atau
   SDK belum siap, pemanggilan langsung melempar exception di tengah alur
   pengguna. Aplikasi catatan tidak boleh berhenti hanya karena gagal mencatat
   event.

Keduanya diselesaikan dengan satu lapisan: fasad `Telemetry` dengan sink yang
dapat diganti.

### 5.2 Fasad dan sink

```dart
static TelemetrySink _sink = const NoopTelemetrySink();

static Future<void> logEvent(String name, {Map<String, Object>? parameters}) async {
  try {
    await _sink.logEvent(name, parameters ?? const {});
  } catch (_) {
    // Sengaja diabaikan.
  }
}
```

| Kelas | Dipakai kapan | Perilaku |
| :--- | :--- | :--- |
| `NoopTelemetrySink` | sebelum `install`, dan setelah `reset` | tidak melakukan apa pun |
| `FirebaseTelemetrySink` | build yang berjalan | meneruskan ke Firebase |
| `RecordingTelemetrySink` | test | menyimpan event dan error di memori |

Bawaan sebelum `install` dipanggil adalah sink kosong. Artinya kode yang
memanggil telemetry sebelum inisialisasi selesai tidak gagal, hanya tidak
mencatat apa pun. Ini penting karena `main()` menunggu Firebase, sementara
widget dapat terbangun lebih dulu.

Blok `try/catch` pada kedua metode bukan kelebihan. Tanpa itu, satu kegagalan
jaringan saat mengirim event akan naik ke `PlatformDispatcher.onError` dan
tercatat sebagai error fatal, sehingga telemetry justru menjadi sumber masalah
yang dilaporkannya.

### 5.3 Tiga jalur penangkapan error

`installCrashHandlers` dipasang setelah `Firebase.initializeApp()` selesai,
bukan sebelumnya. Urutan ini menentukan: handler yang dipasang sebelum Firebase
siap akan membuat error pertama hilang tanpa jejak.

| Jalur | Sumber | `fatal` |
| :--- | :--- | :--- |
| `FlutterError.onError` | kesalahan di dalam framework | `true` |
| `PlatformDispatcher.onError` | error asinkron di luar framework | `true` |
| `Telemetry.recordError` manual | kegagalan yang sudah ditangani | sesuai pemanggil |

Pada `PlatformDispatcher.onError`, nilai balik `true` berarti error sudah
ditangani, sehingga aplikasi tidak dihentikan. Untuk error asinkron yang tidak
tertangani, ini pilihan yang disengaja: penguji tetap dapat melanjutkan
pekerjaan, dan jejaknya tetap terkirim.

Kegagalan `Firebase.initializeApp` sendiri ditangkap dan hanya dicatat di log.
Pada perangkat tanpa Play Services, aplikasi catatan tetap harus dapat dipakai.
Ketiadaan telemetry adalah keadaan yang diterima, bukan alasan menampilkan layar
kosong.

### 5.4 Event dan aturan parameternya

Hanya ada dua nama event, keduanya terdaftar di
`lib/core/telemetry/analytics_events.dart`:

| Event | Pemicu | Build |
| :--- | :--- | :--- |
| `beta_feedback_sent` | penguji menekan Kirim pada dialog umpan balik | beta dan verifikasi |
| `telemetry_selftest` | penguji menekan tombol di layar diagnostik | hanya verifikasi |

Parameter `beta_feedback_sent`:

| Parameter | Nilai | Sifat |
| :--- | :--- | :--- |
| `screen_name` | selalu `notes` | konstanta di kode |
| `comment_length_bucket` | `empty`, `short`, `medium`, `long` | kategori hasil pembulatan |
| `has_note_selected` | `true` atau `false` | boolean |

Kelompok panjang dipakai alih-alih angka mentah karena kelompok lebih tahan
terhadap perubahan kecil dan tidak memberi petunjuk tentang isi tulisan.
Batasnya: `empty` untuk 0 karakter, `short` untuk 1 sampai 39, `medium` untuk
40 sampai 159, dan `long` untuk 160 ke atas.

`AnalyticsEvents.all` memuat daftar nama yang sah, dan test memeriksa bahwa
tidak ada nama lain yang lolos. Tujuannya mencegah salah ketik nama event masuk
ke produksi, yang akibatnya event tidak pernah muncul di dashboard tanpa ada
pesan galat di mana pun.

### 5.5 Umpan balik disimpan lokal

Dialog umpan balik menyimpan teks lewat `BetaFeedbackStore` ke
`SharedPreferences`, lalu mengirim event tanpa teks itu:

```dart
await store.save(BetaFeedback(comment: comment, ...));

await Telemetry.logEvent(
  AnalyticsEvents.betaFeedbackSent,
  parameters: {
    'screen_name': 'notes',
    'comment_length_bucket': commentLengthBucket(comment.length),
    'has_note_selected': widget.hasNoteSelected,
  },
);
```

Alasan teks tidak dikirim ke mana pun: belum ada backend yang memiliki
kebijakan retensi dan kewenangan akses. Menyimpannya lokal membuat data pribadi
tidak keluar dari perangkat penguji. Bila penyimpanan lokal gagal, dialog
menampilkan pesan dan tidak mengirim event, sehingga event yang terkirim selalu
berarti umpan baliknya benar-benar tersimpan.

Dialog juga menyatakan aturan ini secara terbuka kepada penguji: "Teks disimpan
di perangkat ini saja. Yang dikirim ke Analytics hanya panjang komentar, bukan
isinya." Penguji tidak perlu membaca kode untuk tahu apa yang keluar dari
perangkatnya.

### 5.6 Layar diagnostik di balik flag build

```dart
if (kTelemetrySelfTest)
  GoRoute(path: '/diagnostics', builder: (_, _) => const DiagnosticsPage()),
```

`kTelemetrySelfTest` berasal dari `--dart-define`, bukan variabel biasa,
sehingga nilainya ditentukan saat build:

```bash
flutter build apk --release                                    # beta, tanpa layar uji
flutter build apk --release --dart-define=TELEMETRY_SELFTEST=true  # verifikasi
```

Karena rutenya tidak didaftarkan, kode layar itu tidak dapat dicapai sama
sekali pada build beta. Ini berbeda dari menyembunyikan tombol, yang hanya
mengubah tampilan sementara rutenya tetap ada.

Layar diagnostik menyediakan tiga aksi: kirim event Analytics, kirim error
non-fatal, dan picu error asinkron. Yang dipakai untuk bukti di bagian 9 adalah
aksi pertama dan kedua.

### 5.7 Test tanpa Firebase

Fasad di atas memungkinkan test memeriksa event tanpa menyentuh jaringan. Empat
berkas test baru, 40 kasus:

| Berkas | Jumlah kasus | Yang diperiksa |
| :--- | ---: | :--- |
| `test/unit/analytics_events_test.dart` | 16 | Nama event, daftar parameter, batas kelompok panjang |
| `test/widget/beta_feedback_dialog_test.dart` | 10 | Teks yang diketik tidak muncul di parameter event |
| `test/unit/beta_feedback_store_test.dart` | 7 | Simpan, baca ulang, dan hapus umpan balik |
| `test/unit/telemetry_test.dart` | 7 | Sink dapat diganti, kegagalan tidak merambat |

Jumlah test naik dari 97 menjadi 137. Kenaikan 40 itu seluruhnya berasal dari
empat berkas di atas, bukan dari test lama yang diubah.

---

## 6. Kandidat Rilis dan Verifikasi Mutu

### 6.1 Gate mutu

Tiga gate yang sama dengan Week 13 dijalankan pada kandidat sebelum artefak
dinyatakan siap.

<img src="screenshots/release-gates.png" width="760" alt="Hasil gate format, analyze, dan test">

| Gate | Perintah | Exit code | Durasi | Hasil |
| :--- | :--- | ---: | ---: | :--- |
| Format | `dart format --output=none --set-exit-if-changed .` | 0 | 2,5 detik | 81 berkas, 0 berubah |
| Analisis | `flutter analyze --fatal-infos` | 0 | 57,3 detik | `No issues found!` |
| Test | `flutter test` | 0 | 14,7 detik | 137 test lulus |

`--fatal-infos` dipakai supaya catatan tingkat info pun menggagalkan gate.
Tanpa flag itu, `flutter analyze` dapat keluar dengan kode 0 walaupun ada
catatan yang seharusnya dibersihkan.

### 6.2 Versi dan commit

<img src="screenshots/release-version.png" width="760" alt="Pemeriksaan versi pubspec dan app_info">

```
pubspec.yaml        : 1.2.0+3
app_info.dart       : 1.2.0+3
nama versi          : 1.2.0
build number        : 3
status              : COCOK
```

Kandidat dibangun dari commit yang tercatat, bukan dari working tree yang belum
di-commit:

<img src="screenshots/release-commit.png" width="760" alt="Commit rilis, cabang, dan status berkas">

Commit yang dilaporkan adalah `c30a7a9`, yaitu commit terakhir yang menyentuh
kode. Commit sesudahnya hanya menambah berkas bukti, dan menyebutnya sebagai
commit rilis akan menyesatkan karena isi APK tidak berubah olehnya.

Baris `perubahan kode` dihitung di luar folder `tool/release/results/` dan
`screenshots/`. Kedua folder itu ditulis oleh skrip bukti sendiri, sehingga
kalau ikut dihitung hasilnya selalu "kotor" dan angkanya bergerak setiap skrip
dijalankan.

### 6.3 Artefak

<img src="screenshots/release-artifacts.png" width="760" alt="Ukuran dan sha256 AAB serta APK">

| Artefak | Ukuran | SHA-256 |
| :--- | ---: | :--- |
| `app-release.aab` | 55.892.564 byte (53,3 MB) | `b792aca7d75bc807...` |
| `app-release.apk` | 56.300.622 byte (53,69 MB) | `979ea25b65e4989c...` |

Hash dicatat agar artefak yang diuji dapat dibuktikan sama dengan artefak yang
diserahkan. Pemeriksaan ini bukan formalitas. Pada proses penyusunan laporan
ini, APK di folder `build/` pernah tertimpa build verifikasi, dan hash yang
berbeda langsung menunjukkan bahwa berkas yang ada bukan kandidat beta. Artefak
beta dipulihkan dari salinan, hash dicocokkan ulang, lalu pengumpulan bukti
diulang.

### 6.4 Isi manifest APK

Manifest diperiksa dengan `aapt2 dump badging` pada APK yang benar-benar akan
dipasang, bukan pada berkas sumber.

<img src="screenshots/release-manifest.png" width="760" alt="Isi manifest APK release">

| Hal | Nilai | Cocok dengan sumber |
| :--- | :--- | :--- |
| `versionCode` | `3` | ya |
| `versionName` | `1.2.0` | ya |
| `minSdkVersion` | `24` | ya |
| `targetSdkVersion` | `36` | ya |
| Label | `Clean Notes` | ya |

Izin yang tercatat di APK:

| Izin | Asal |
| :--- | :--- |
| `android.permission.INTERNET` | ditulis di manifest, dibutuhkan |
| `android.permission.ACCESS_NETWORK_STATE` | disisipkan library |
| `android.permission.WAKE_LOCK` | disisipkan library |
| `com.google.android.gms.permission.AD_ID` | disisipkan Firebase Analytics |
| `android.permission.ACCESS_ADSERVICES_ATTRIBUTION` | disisipkan Firebase Analytics |
| `android.permission.ACCESS_ADSERVICES_AD_ID` | disisipkan Firebase Analytics |
| `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE` | disisipkan library |

Empat izin terakhir tidak ditulis di manifest sumber. Ini temuan yang dibahas
di bagian 11, dan jenis temuan yang tidak akan muncul dari pengujian manual
biasa karena aplikasi tetap berjalan normal.

### 6.5 CI pada commit yang sama

| Run | Commit | Event | Status | Durasi |
| ---: | :--- | :--- | :--- | ---: |
| `46174423877` | `34e7ef4` | push | success | 420 detik |
| `46176094375` | `03e1770` | push | success | 356 detik |

Run pertama mencakup seluruh step, termasuk build APK dan AAB. Tautan:
<https://github.com/RizkiHadiono/244107020198-mobile-course/actions/runs/46174423877>

Run kedua adalah commit yang memuat laporan ini, dan seluruh step-nya juga
berstatus success, termasuk build APK dan AAB. Tautan:
<https://github.com/RizkiHadiono/244107020198-mobile-course/actions/runs/46176094375>

Run untuk commit dokumentasi berikutnya tidak didaftarkan satu per satu, karena
setiap penambahan daftar akan menghasilkan commit baru dan memicu run
berikutnya. Daftar terbaru selalu dapat dilihat di tab Actions. Yang penting
bukan jumlah run, melainkan bahwa kode yang sama tetap lulus gate yang sama
pada setiap commit.

Satu hal yang perlu dicatat: run untuk commit `7c68107` berstatus `cancelled`,
bukan `failure`. Workflow memakai `cancel-in-progress: true`, sehingga run yang
lebih lama pada cabang yang sama dihentikan saat commit berikutnya di-push.
Status itu bukan tanda kegagalan, dan bukan pula tanda lulus.

---

## 7. Distribusi ke Penguji

### 7.1 Mengapa lewat REST API

Distribusi dijalankan dengan Firebase App Distribution REST API, bukan dengan
`firebase appdistribution:distribute`. Alasannya praktis dan perlu dicatat:

`firebase login` mencetak tautan yang terikat pada proses yang mencetaknya.
Proses itu berakhir sebelum kode verifikasi sempat dimasukkan, sehingga server
menjawab `Unable to verify client`. Percobaan berikutnya gagal karena tautan
yang sama tidak dapat dipakai ulang.

REST API memberi hasil yang sama, dan justru lebih baik untuk bukti karena
setiap respons dapat disimpan apa adanya. Kekurangannya, seluruh urutan harus
ditulis sendiri. Karena itu urutan itu dibungkus menjadi
`tool/release/distribution.mjs`, yang punya dua mode:

| Mode | Yang dilakukan |
| :--- | :--- |
| `upload` | unggah APK, isi catatan rilis, distribusikan |
| `verify` | baca keadaan dari server, tulis `results/distribution.txt` |

Token akses tidak pernah ditulis ke berkas mana pun. Nilainya hanya dibaca dari
variabel lingkungan `FIREBASE_ACCESS_TOKEN`, dan seluruh keluaran yang disimpan
sudah dipastikan tidak memuatnya.

### 7.2 Urutan pemanggilan

| # | Panggilan | Hasil |
| ---: | :--- | :--- |
| 1 | `POST /v1/projects/{n}/groups` | Grup `beta-testers` dibuat |
| 2 | `POST /upload/v1/.../releases:upload` | Operation dengan ID sama dengan sha256 APK |
| 3 | `PATCH /v1/{release}?updateMask=releaseNotes.text` | Catatan rilis tersimpan |
| 4 | `POST /v1/{release}:distribute` | Rilis dikirim ke grup dan penguji |

Langkah 2 adalah yang paling menarik. ID operation yang dikembalikan server
adalah `979ea25b65e4989cb377cb02fd8124ac100baae17b13a04d871d446aa9ab361c`,
yaitu sha256 APK yang dibangun di bagian 6.3. Artinya berkas yang diterima
server sama persis dengan berkas yang diuji, dan kesamaan itu dibuktikan oleh
server, bukan oleh pencatatan lokal.

### 7.3 Kendala yang ditemui

| # | Kendala | Penyebab | Penyelesaian |
| ---: | :--- | :--- | :--- |
| 1 | `firebase login` gagal verifikasi klien | Tautan terikat pada proses yang mencetaknya | Beralih ke REST API dengan token dari `gcloud` |
| 2 | `403 SERVICE_DISABLED` padahal API aktif | Token dari `gcloud auth print-access-token` tidak membawa quota project | Menambahkan header `x-goog-user-project: campus-notify-4a9ca` |
| 3 | `groups:batchJoin` menjawab `404` padahal grup dapat dibaca | Tidak diketahui, grup ada dan `GET` berhasil pada detik yang sama | Penguji ditambahkan lewat `testerEmails` pada panggilan `distribute` |

Kendala kedua paling mudah disalahartikan. Pesan galatnya menyebut
"requires a quota project", bukan "permission denied" dalam arti izin akses,
dan API-nya memang sudah aktif. Tanpa membaca pesan itu dengan teliti,
kesimpulannya akan salah: orang akan mengira akunnya tidak punya akses ke
proyek, lalu mencabut dan memberi ulang peran yang sebenarnya sudah benar.

### 7.4 Yang tercatat di server

<img src="screenshots/release-distribution.png" width="760" alt="Bukti distribusi Firebase App Distribution">

Isi gambar di atas dibaca ulang dari server lewat `distribution.mjs verify`,
bukan disalin dari catatan pengembang. Perbedaannya penting: catatan dapat
keliru, respons server tidak.

| Hal | Nilai |
| :--- | :--- |
| Proyek | `campus-notify-4a9ca` (`1000454076185`) |
| App ID | `1:1000454076185:android:d3a70dc1027e4d6bbaf788` |
| ID rilis | `1fbv8cktj7ep8` |
| Versi | `1.2.0+3` |
| Jenis biner | APK |
| Dibuat | 2026-11-28 18:03:08 UTC |
| Kedaluwarsa | 2027-04-27 18:03:08 UTC |
| Grup | `beta-testers`, `releaseCount: 1` |
| Penguji | `rizkihadiono2@gmail.com` |

### 7.5 Bukti dari sisi penguji

Sisi server membuktikan rilis terkirim. Sisi penguji dibuktikan dengan
tangkapan layar halaman App Distribution yang dibuka dari perangkat, satu menit
setelah rilis dibuat.

<img src="screenshots/distribution-tester-01.png" width="320" alt="Halaman penguji App Distribution menampilkan rilis 1.2.0 (3)">

| Hal | Nilai pada layar | Cocok dengan server |
| :--- | :--- | :--- |
| Nama aplikasi | Clean Notes | ya |
| Package | `com.example.week14_deployment_monitoring` | ya |
| Versi | `1.2.0 (3)` | ya, `1.2.0+3` |
| Label | Terbaru | ya, hanya ada satu rilis |
| Waktu rilis | 29 Nov 2026 01.03.08 | `2026-11-28T18:03:08Z`, selisih 7 jam karena zona waktu perangkat |
| Catatan rilis | teks yang sama kata per kata | ya, hasil `PATCH` di langkah 3 |
| Tombol | Download | tersedia |

Kecocokan catatan rilis adalah bagian yang paling meyakinkan. Teks itu tidak
diketik di halaman, melainkan dikirim lewat `PATCH` pada 28 November 18:03 UTC.
Halaman penguji yang menampilkan teks yang sama berarti halaman itu membaca
rilis yang sama.

### 7.6 Batas bukti ini

Dua hal belum terbukti, dan keduanya perlu disebut karena gambar di atas mudah
dibaca sebagai bukti yang lebih kuat daripada kenyataannya.

**Pertama, pemasangan belum terbukti.** Tombol `Download` terlihat, tetapi tidak
ada bukti unduhan selesai dan aplikasi dibuka dari situ. Pengujian di bagian 8
memakai `adb` dengan APK yang hash-nya sama, bukan tautan undangan.

**Kedua, akun yang tampil bukan alamat penguji yang diundang.** Baris `Kontak`
menampilkan `rizkihadiono95@gmail.com`, yaitu akun pemilik proyek, sedangkan
penguji yang diundang adalah `rizkihadiono2@gmail.com`. Halaman penguji memang
dapat dibuka pemilik proyek. Karena itu gambar ini membuktikan halaman penguji
dan rilisnya berfungsi, belum membuktikan undangan sampai ke alamat penguji
tersebut.

Dengan begitu batasnya menyempit tetapi belum hilang. Yang sudah terbukti:
rilis terkirim ke grup, halaman penguji menampilkannya dengan versi dan catatan
yang benar, dan berkasnya tersedia untuk diunduh.

---

## 8. Hasil Uji pada Perangkat

### 8.1 Perangkat

<img src="screenshots/device-test.png" width="760" alt="Perangkat uji dan paket terpasang">

| Hal | Nilai |
| :--- | :--- |
| Model | `sdk_gphone16k_x86_64` |
| Versi Android | 17 |
| API level | 37 |
| Arsitektur | x86_64 |
| Tipe build | user |
| Ukuran layar | 1080 x 2400, kerapatan 420 |
| `versionName` terpasang | `1.2.0` |
| `versionCode` terpasang | `3` |

Perangkat yang dipakai adalah emulator, bukan perangkat fisik. Perbedaan itu
penting dan tidak disembunyikan: emulator membuktikan aplikasi berjalan, bukan
bahwa aplikasi nyaman dipakai di perangkat sungguhan.

### 8.2 Delapan skenario

Semua skenario dijalankan pada build beta yang sesungguhnya, yaitu APK tanpa
flag verifikasi. Tangkapan layar diambil dari perangkat lewat `adb shell
screencap`, bukan dari emulator UI di komputer.

| # | Skenario | Harapan | Hasil | Bukti |
| ---: | :--- | :--- | :--- | :--- |
| 1 | Buka aplikasi setelah instalasi bersih | Layar masuk tampil | Sesuai | <img src="screenshots/test-01-masuk.png" width="320" alt="Layar masuk"> |
| 2 | Masuk dengan akun uji | Daftar catatan kosong tampil | Sesuai | <img src="screenshots/test-02-daftar-kosong.png" width="320" alt="Daftar kosong"> |
| 3 | Buat catatan baru | Dialog terisi dan dapat disimpan | Sesuai | <img src="screenshots/test-03-dialog-baru.png" width="320" alt="Dialog catatan baru"> |
| 4 | Simpan lalu buka ulang aplikasi | Catatan tetap ada | Sesuai | <img src="screenshots/test-04-catatan-tersimpan.png" width="320" alt="Catatan tersimpan"> |
| 5 | Cari kata kunci `beta` | Catatan ditemukan | Sesuai | <img src="screenshots/test-05-pencarian.png" width="320" alt="Hasil pencarian"> |
| 6 | Buka menu tambahan | Hanya ada Kirim umpan balik | Sesuai | <img src="screenshots/test-06-menu-beta.png" width="320" alt="Menu build beta"> |
| 7 | Isi dan kirim umpan balik | Dialog menyebut versi build | Sesuai | <img src="screenshots/test-07-umpan-balik.png" width="320" alt="Dialog umpan balik"> |
| 8 | Setelah umpan balik dikirim | Dialog tertutup, aplikasi tetap berjalan | Sesuai | <img src="screenshots/test-08-setelah-kirim.png" width="320" alt="Setelah umpan balik dikirim"> |

Skenario 4 diuji dengan menutup paksa aplikasi lewat `am force-stop`, lalu
membukanya kembali. Catatan tetap ada, yang berarti penyimpanan lokal bekerja
seperti yang dirancang pada Week 5.

Skenario 6 juga membuktikan hal lain: menu pada build beta hanya memuat satu
item, yaitu Kirim umpan balik. Tidak ada item menuju layar diagnostik, sesuai
rancangan di bagian 5.6.

### 8.3 Bukti layar uji tidak ikut ke biner

Build beta dan build verifikasi memakai kode yang sama, dibedakan hanya oleh
`--dart-define`. Karena itu perlu dibuktikan bahwa layar diagnostik benar-benar
hilang dari biner, bukan sekadar tombolnya tidak tampil.

<img src="screenshots/release-apk-compare.png" width="760" alt="Perbandingan string pada libapp.so kedua build">

| String yang dicari | Build beta | Build verifikasi |
| :--- | :--- | :--- |
| `Diagnostik Telemetry` | tidak ada | ada |
| `Kirim error non-fatal` | tidak ada | ada |
| `telemetry_selftest` | tidak ada | ada |
| `TELEMETRY_SELFTEST` | tidak ada | ada |
| `Umpan Balik Beta` | ada | ada |
| `Kirim umpan balik` | ada | ada |
| `beta_feedback_sent` | ada | ada |
| `Teks disimpan di perangkat ini saja` | ada | ada |

| Kelompok penanda | Beta | Verifikasi |
| :--- | :--- | :--- |
| Layar diagnostik | 0 dari 4 | 4 dari 4 |
| Fitur umpan balik | 4 dari 4 | 4 dari 4 |

Pemeriksaan dilakukan pada `lib/libapp.so` di dalam APK, tempat kode Dart
dikompilasi. Empat penanda layar diagnostik tidak ditemukan di build beta dan
ditemukan di build verifikasi. Empat penanda umpan balik ditemukan di kedua
build, sesuai rancangan, karena fitur itu memang untuk penguji.

Dua layar yang hanya ada pada build verifikasi dipakai untuk membuktikan jalur
telemetry, dan sengaja diberi nama berbeda agar tidak tertukar dengan bukti
pengujian beta:

| Layar | Hanya di build verifikasi | Bukti |
| :--- | :--- | :--- |
| Diagnostik telemetry | Ya | <img src="screenshots/verify-01-diagnostik.png" width="320" alt="Layar diagnostik"> |
| Konfirmasi error non-fatal | Ya | <img src="screenshots/verify-02-nonfatal.png" width="320" alt="Konfirmasi error non-fatal"> |

---

## 9. Bukti Crashlytics dan Analytics

### 9.1 Rantai pengiriman Crashlytics

<img src="screenshots/telemetry-crashlytics.png" width="760" alt="Rantai log pengiriman laporan Crashlytics">

Setiap baris menjawab pertanyaan berbeda:

| Baris log | Yang dibuktikan |
| :--- | :--- |
| `Initializing Firebase Crashlytics 21.1.0` | SDK menyala pada build ini, bukan pada build lain |
| `Successfully configured exception handler` | Handler terpasang |
| `Persisting non-fatal event` | Error dari layar diagnostik masuk ke penyimpanan Crashlytics |
| `Finalizing report for session` | Laporan disusun saat sesi ditutup |
| `enqueued to DataTransport` | Laporan masuk antrean pengiriman, bukan hanya tersimpan |
| `Making request to ... batchlog` | Aplikasi benar-benar mengirim permintaan HTTP |
| `Status Code: 200` | Server Crashlytics menerima laporan |

Baris terakhir yang paling penting. Tanpa `Status Code: 200`, yang dimiliki
hanya catatan lokal bahwa aplikasi berniat mengirim. Dengan baris itu,
penerimaan di sisi server ikut terbukti.

### 9.2 Cara memperolehnya

Crashlytics hanya mengirim laporan setelah sesi sebelumnya ditutup. Urutannya
karena itu: picu error, tutup paksa aplikasi, buka kembali, lalu tunggu sekitar
20 detik.

Pada percobaan pertama, log dibersihkan sebelum aplikasi dibuka ulang, sehingga
baris `Persisting non-fatal event` hilang dan rantainya tidak utuh. Percobaan
diulang tanpa membersihkan log di tengah jalan, dan hasilnya seperti gambar di
atas. Ini contoh kegagalan yang bukan karena kode salah, melainkan karena cara
mengambil bukti yang keliru.

Yang dipakai adalah error non-fatal, bukan crash. Alasannya, crash yang
menghentikan proses membuat aplikasi harus dibuka ulang, dan pada emulator hal
itu menyulitkan pencatatan bukti berurutan. Error non-fatal sudah membuktikan
jalur pengiriman bekerja.

### 9.3 Event Analytics

<img src="screenshots/telemetry-analytics.png" width="760" alt="Event Analytics pada log FA-SVC">

Ada dua event pada gambar, dan keduanya perlu dibaca bersama:

| Event | Waktu | Asal build | Parameter |
| :--- | :--- | :--- | :--- |
| `telemetry_selftest` | 19:14:03 | verifikasi | `build_label=verify`, `screen_name=diagnostics` |
| `beta_feedback_sent` | 19:15:56 | verifikasi | `screen_name=notes`, `has_note_selected=0`, `comment_length_bucket=short` |

Event `beta_feedback_sent` juga muncul pada log build beta pada 19:05:24 dengan
parameter yang sama. Dua kemunculan itu berguna: yang pertama membuktikan event
dapat terkirim dari build verifikasi, yang kedua membuktikan event yang sama
benar-benar terkirim dari build yang diserahkan ke penguji.

Event `telemetry_selftest` hanya dapat berasal dari build verifikasi, karena
namanya tidak ada di biner build beta. Ini konsisten dengan hasil perbandingan
APK di bagian 8.3, dan menjadi pemeriksaan silang yang tidak direncanakan
sebelumnya.

Event otomatis seperti `first_open` dan `session_start` memang ikut terkirim,
tetapi tidak dipakai sebagai bukti. Event itu terkirim tanpa tindakan penguji,
sehingga tidak membuktikan apa pun tentang aplikasi selain bahwa SDK hidup.

### 9.4 Bukti teks penguji tidak ikut terkirim

Teks yang diketik pada pengujian ini adalah "Tombol simpan agak kecil di layar
kecil". Setelah event terkirim, log diperiksa untuk setiap kata di kalimat itu.
Hasilnya nol kemunculan. Pemeriksaan yang sama dilakukan untuk kata dari catatan
uji, "Rapat studi kasus beta", juga nol kemunculan.

Yang tetap terkirim adalah kelompok panjangnya. Nilai `short` berarti panjang
komentar antara 1 dan 39 karakter. Kelompok itu cukup untuk menilai apakah
penguji mau menulis, dan tidak cukup untuk merekonstruksi tulisannya.

### 9.5 Penyamaran log

Log mentah memuat penanda perangkat yang tidak perlu dipublikasikan: Firebase
installation ID, Crashlytics install ID, session ID, dan ID layar Analytics.
`tool/release/sanitize.mjs` menyamarkan semuanya sebelum log dirender menjadi
gambar.

| Hal | Nilai |
| :--- | :--- |
| Penanda sensitif ditemukan di log mentah | 48 |
| Penanda yang lolos ke berkas bersih | 0 |
| Berkas yang diproses | 3 (`crashlytics`, `analytics`, `analytics-beta`) |

Skrip ini tidak hanya menyamarkan, tetapi memeriksa ulang keluarannya sendiri.
Bila satu penanda lolos, skrip keluar dengan kode bukan nol dan proses render
dihentikan. Kegagalan penyamaran karena itu tidak dapat lewat diam-diam.

Yang sengaja tidak disamarkan: nama event, nama parameter, versi SDK, stempel
waktu, dan nama package. Semuanya diperlukan untuk membaca bukti, dan tidak ada
yang mengidentifikasi orang.

---

## 10. Versioning dan Tag

### 10.1 Versi

```yaml
version: 1.2.0+3
```

### 10.2 Tag

Tag `v1.2.0-beta.1` dibuat sebagai tag anotasi pada commit yang artefaknya
sudah dibangun dan diuji, bukan pada commit dokumentasi sesudahnya.

```bash
git tag -a v1.2.0-beta.1 c30a7a9 -m "Kandidat beta 1.2.0+3, build 3, didistribusikan lewat Firebase App Distribution"
git push origin v1.2.0-beta.1
```

| Aspek | Nilai |
| :--- | :--- |
| Nama tag | `v1.2.0-beta.1` |
| Jenis | anotasi |
| Commit yang ditandai | `c30a7a9` |
| Commit puncak saat itu | `34e7ef4` |
| Versi aplikasi | `1.2.0+3` |
| Run CI untuk commit puncak | `46174423877`, success |

Nama tag memakai akhiran `-beta.1` karena ini bukan rilis final. Rilis final
baru layak diberi tag `v1.2.0` setelah empat syarat di bagian 11.3 terpenuhi.

Alasan tag tidak diletakkan pada `34e7ef4`: commit itu hanya menambah berkas
bukti dan skrip distribusi. Menandainya sebagai rilis akan menyiratkan artefak
dibangun dari sana, padahal isi APK tidak berubah olehnya.

---

## 11. Temuan, Dampak, dan Keputusan

### 11.1 Temuan

| # | Temuan | Bukti | Dampak |
| ---: | :--- | :--- | :--- |
| 1 | APK ditandatangani sertifikat debug (`CN=Android Debug`) | `apksigner verify --print-certs` | Play Console menolak APK ini. Sertifikat debug berbeda antar mesin, sehingga build dari komputer lain tidak dikenali sebagai aplikasi yang sama |
| 2 | Izin `AD_ID` dan `ACCESS_ADSERVICES_AD_ID` ikut ke APK | `aapt2 dump badging` | Formulir keamanan data Play Console harus menyatakan penggunaan advertising ID, padahal aplikasi tidak memakainya |
| 3 | `Mapping file ID is: null` pada log Crashlytics | `adb logcat` | Stack trace di dashboard belum dapat dibaca sebagai nama fungsi |
| 4 | Pengujian hanya pada emulator | `device.txt` | Perilaku pada perangkat fisik belum terbukti |
| 5 | Crash fatal belum diuji | `langkah-berikutnya.md` | Jalur pelaporan crash fatal belum terbukti bekerja pada build ini |
| 6 | Belum ada App Check | `langkah-berikutnya.md` | Siapa pun yang memegang `google-services.json` dapat mengirim event ke proyek yang sama |
| 7 | Keyboard menutupi tombol masuk pada layar kecil | Pengamatan saat pengujian | Pengguna harus menutup keyboard lebih dulu. Bukan kegagalan fungsi, tetapi mengurangi kenyamanan |
| 8 | Pemasangan dari tautan App Distribution belum terbukti | Tangkapan layar halaman penguji; baris `Kontak` menampilkan akun pemilik proyek | Rantai distribusi terbukti sampai halaman unduhan, belum sampai aplikasi terbuka di perangkat penguji |

Temuan 1 sampai 3 baru terlihat karena bukti diperiksa pada tingkat artefak dan
log, bukan dari tampilan aplikasi. Ketiganya tidak akan muncul dari pengujian
manual biasa, karena aplikasi tetap berjalan normal pada ketiga keadaan itu.

### 11.2 Dampak

Temuan 1 dan 2 menghalangi jalur Play Console, tetapi tidak menghalangi App
Distribution. Karena itu beta masih dapat diserahkan ke penguji terbatas,
sementara rilis publik ditahan.

Temuan 3 tidak menghalangi pengujian, tetapi melemahkan nilai monitoring.
Laporan crash yang tidak terbaca hanya memberi tahu bahwa ada masalah, bukan di
mana masalahnya. Untuk beta terbatas ini masih dapat diterima karena jumlah
penguji sedikit dan mereka dapat melapor langsung. Untuk rilis publik, ini harus
diperbaiki lebih dulu.

Temuan 4 dan 5 membatasi kesimpulan. Yang dapat dikatakan adalah aplikasi
berjalan benar pada emulator Android 17. Yang belum dapat dikatakan adalah
aplikasi nyaman dipakai di perangkat sungguhan.

Temuan 8 membatasi klaim distribusi. Yang terbukti adalah rilis sampai ke
halaman unduhan penguji, bukan bahwa penguji memasang dan membukanya.

### 11.3 Keputusan

**Lanjut ke beta terbatas, tahan rilis publik.**

Alasan melanjutkan: seluruh alur utama berjalan pada build yang diserahkan,
telemetry terbukti sampai diterima server, dan tidak ada data pengguna yang
bocor ke Analytics.

Alasan menahan rilis publik, dengan urutan kepentingan:

1. Ganti signing release dengan keystore produksi.
2. Hapus izin `AD_ID` atau deklarasikan penggunaannya secara benar.
3. Unggah berkas simbol agar stack trace terbaca.
4. Uji pada minimal satu perangkat fisik, termasuk satu crash fatal yang sengaja
   dipicu.

Empat syarat itu bukan daftar keinginan. Selama salah satunya belum terpenuhi,
rilis publik akan menghasilkan data monitoring yang tidak dapat ditindaklanjuti
atau ditolak oleh Play Console.

---

## 12. Penggunaan AI dan Verifikasinya

### 12.1 Bagian yang dikerjakan bersama AI

| Bagian | Peran AI | Peran saya |
| :--- | :--- | :--- |
| Fasad `Telemetry` dan sink yang dapat diganti | Mengusulkan bentuk antarmuka agar widget test tidak memerlukan Firebase | Memutuskan pemisahan ini perlu, lalu memeriksa bahwa test benar-benar berjalan tanpa Firebase |
| `analytics_events.dart` | Menyusun daftar event dan aturan parameter | Menetapkan bahwa teks umpan balik tidak boleh dikirim, dan memeriksa setiap parameter |
| Skrip `sanitize.mjs`, `compare-apk.mjs`, `collect.mjs`, `distribution.mjs` | Menulis kerangka dan aturan | Menjalankan, menemukan kebocoran penanda, dan meminta aturan ditambah |
| `docs/telemetry.md` | Menyusun tabel data yang dikirim dan tidak | Memeriksa tabel terhadap manifest APK, dan menemukan klaim soal advertising ID tidak akurat |
| Teks laporan ini | Membantu menyusun kalimat | Memastikan setiap angka berasal dari berkas hasil, bukan dari ingatan |

### 12.2 Cara saran AI diperiksa

Setiap saran diperlakukan sebagai usulan yang harus lulus pemeriksaan, bukan
sebagai jawaban. Tiga cara yang dipakai:

**Pertama, dijalankan dan dilihat keluarannya.** Saran yang tidak dapat
dijalankan tidak dipakai. Contohnya, `sanitize.mjs` versi pertama gagal karena
fungsi lokal bernama `process` menutupi objek bawaan Node. Kegagalan itu terlihat
dari pesan galat, bukan dari pembacaan kode.

**Kedua, dicocokkan dengan sumber yang lebih kuat daripada saran itu sendiri.**
Klaim "izin iklan tidak diaktifkan" pada `docs/telemetry.md` adalah saran yang
tampak masuk akal. Yang membantahnya adalah keluaran `aapt2 dump badging`, yang
menunjukkan izin `AD_ID` benar-benar ada di APK. Dokumen diperbaiki, bukan
keluarannya.

**Ketiga, diuji dengan masukan yang sengaja dibuat gagal.** Untuk memastikan
teks umpan balik tidak terkirim, yang diuji bukan hanya kasus normal. Teks uji
diisi kalimat yang mudah dicari, lalu log diperiksa kata demi kata. Bila satu
kata muncul, berarti klaim privasi gagal.

Ada satu saran AI yang sengaja **tidak** dipakai. AI mengusulkan agar layar
diagnostik disembunyikan dari menu pada build beta. Usulan itu ditolak karena
menyembunyikan tombol tidak sama dengan menghapus kode: rute masih dapat dibuka
lewat deep link. Yang dipakai adalah pendekatan yang dapat dibuktikan, yaitu
rute tidak didaftarkan sama sekali, lalu dibuktikan lewat pencarian string pada
`libapp.so`.

### 12.3 Kesalahan pada hasil AI yang ditemukan

| Kesalahan | Cara ditemukan | Perbaikan |
| :--- | :--- | :--- |
| Skrip penyamaran melaporkan "0 penanda disamarkan" padahal log berisi ID | Angka nol tidak masuk akal untuk logcat yang penuh sesi | Hitungan dipindah ke seluruh log mentah, bukan hanya baris yang lolos saringan |
| Satu session ID lolos karena polanya tidak tercakup | Pemeriksaan ulang keluaran menemukan sisa | Aturan `appQualitySessionId` dan `ga_previous_id` ditambahkan |
| Kalimat kesimpulan `compare-apk.mjs` menyebut "8 dari 8 penanda layar diagnostik", padahal 4 di antaranya penanda umpan balik | Dibaca ulang saat menyusun laporan | Kesimpulan dipisah menjadi dua baris dengan penyebut yang benar: diagnostik 0/4 dan 4/4, umpan balik 4/4 dan 4/4 |
| Klaim "izin iklan tidak diaktifkan" pada dokumen telemetry | Dibandingkan dengan keluaran `aapt2 dump badging` | Klaim diganti menjadi pengakuan bahwa izin itu ada di APK |

Kesalahan ketiga penting dicatat karena menunjukkan jenis kesalahan yang paling
mudah lolos: bukan angka yang salah, melainkan label yang salah pada angka yang
benar. Angka 8 benar, penyebutnya benar, tetapi separuh dari yang dihitung
bukan hal yang diklaim.

---

## 13. Kendala

| # | Kendala | Solusi |
| :--- | :--- | :--- |
| 1 | Widget test gagal setelah Firebase ditambahkan | Fasad `Telemetry` dengan `NoopTelemetrySink` sebagai bawaan, dan `RecordingTelemetrySink` untuk test |
| 2 | `firebase login` gagal dengan `Unable to verify client` | Distribusi lewat REST API dengan token dari `gcloud` |
| 3 | REST API menolak dengan `403 SERVICE_DISABLED` | Header `x-goog-user-project` ditambahkan pada setiap panggilan |
| 4 | `groups:batchJoin` menjawab `404` | Penguji ditambahkan lewat `testerEmails` pada `distribute` |
| 5 | APK di `build/` tertimpa build verifikasi | Artefak beta dipulihkan dari salinan, hash dicocokkan ulang, bukti dikumpulkan ulang |
| 6 | Crashlytics tidak mengirim selama sesi masih terbuka | Urutan: picu error, tutup paksa, buka ulang, tunggu 20 detik |
| 7 | Log Crashlytics dan Analytics tidak muncul pada level default | `setprop log.tag.FirebaseCrashlytics VERBOSE`, `log.tag.FA`, `log.tag.FA-SVC` |
| 8 | `adb shell run-as` gagal membaca data aplikasi | Package tidak debuggable pada build release. Bukti diambil dari logcat, bukan dari berkas internal |
| 9 | `adb shell input text` merusak teks dengan spasi | Setiap kata dikirim terpisah dengan `%s` di antaranya |
| 10 | `sanitize.mjs` melaporkan 0 penanda padahal log penuh ID | Hitungan dipindah ke seluruh log mentah |

Kendala 5 adalah yang paling berbahaya di daftar ini. Tanpa pemeriksaan hash,
laporan ini akan memuat hash build verifikasi sambil menyebutnya sebagai build
beta, dan tidak ada satu pun tanda di layar yang menunjukkan kekeliruan itu.

---

## 14. Refleksi

### Yang berubah dari cara kerja sebelumnya

Pada Week 13, pertanyaan yang dijawab pipeline adalah "apakah kode ini sehat".
Week 14 mempertanyakan hal yang berbeda: "apakah build ini layak diserahkan, dan
apakah setelah diserahkan saya tahu apa yang terjadi".

Perbedaannya terasa pada dua temuan. Izin `AD_ID` dan sertifikat debug tidak
pernah muncul di gate mana pun, karena keduanya bukan kesalahan kode. Keduanya
hanya terlihat saat artefak diperiksa sebagai artefak, bukan sebagai hasil
kompilasi. Gate yang hijau dan build yang layak diserahkan ternyata dua hal
yang berbeda.

### Bagian yang paling mengubah cara saya membaca bukti

Distribusi mengajarkan hal yang tidak saya duga. Respons server yang menyatakan
rilis dibuat terasa seperti bukti yang kuat, sampai muncul pertanyaan
sederhana: apakah penguji benar-benar dapat membukanya? Ternyata respons itu
tidak menjawabnya sama sekali.

Setelah tangkapan layar halaman penguji diperiksa, batasnya bergeser lagi:
halaman itu terbukti menampilkan rilis dengan catatan yang benar, tetapi akun
yang tampil adalah akun pemilik proyek, bukan alamat penguji yang diundang.
Setiap kali satu bukti diperiksa, pertanyaan berikutnya muncul, dan sebagian
pertanyaan itu tidak dapat dijawab oleh bukti yang ada.

Ini pelajaran yang lebih berguna daripada pelajaran tentang API. Bukti tidak
menjadi benar karena terlihat meyakinkan. Bukti menjadi benar karena
pertanyaannya dijawab sampai habis, dan bagian yang tidak terjawab disebut
sebagai bagian yang tidak terjawab.

### Bagian yang membuat saya mengubah rancangan

Rancangan awal menaruh tombol diagnostik di menu, lalu menyembunyikannya pada
build beta. Rancangan itu dibatalkan setelah pertanyaan "apakah rute masih
dapat dibuka" tidak dapat dijawab dengan "tidak".

Penggantinya adalah flag `--dart-define` yang menentukan pendaftaran rute.
Konsekuensinya lebih berat: dua build harus dibangun dan diuji, dan hash
keduanya harus dicatat agar tidak tertukar. Tetapi hasilnya dapat dibuktikan
pada tingkat biner, dan pembuktian itu yang membuat klaim "penguji tidak dapat
membuka layar uji" layak ditulis.

### Batas antara otomatis dan manual

Ada tiga pekerjaan yang tetap manual dan sebaiknya tetap begitu untuk sekarang:
membuat keystore produksi, mencabut API key yang sudah ter-push, dan memutuskan
kebijakan retensi data. Ketiganya menyangkut rahasia atau keputusan pemilik
proyek, dan tidak satu pun boleh dijalankan otomatis oleh pipeline yang berjalan
untuk pull request.

Satu pekerjaan lain seharusnya sudah otomatis tetapi belum: unggahan ke App
Distribution. Skripnya sudah ada dan seluruh urutannya sudah terbukti berjalan.
Yang kurang hanya service account sebagai kredensial. Menambahkannya berarti
menambah rahasia baru ke repository, dan itu keputusan pemilik proyek.

### Yang belum tercapai pada laporan ini

| # | Yang belum tercapai | Alasan |
| ---: | :--- | :--- |
| 1 | Bukti pemasangan dari tautan App Distribution | Tangkapan layar menunjukkan halaman unduhan, bukan unduhan selesai dan aplikasi terbuka |
| 2 | Bukti undangan sampai ke alamat penguji yang diundang | Akun pada tangkapan layar adalah akun pemilik proyek |
| 3 | Uji crash fatal | Sengaja dilewati, dicatat sebagai batas |
| 4 | Uji pada perangkat fisik | Hanya tersedia emulator |
| 5 | Stack trace terbaca sebagai nama fungsi | Berkas simbol belum diunggah |

Poin 1 dan 2 adalah yang paling mudah ditutup, karena keduanya hanya menuntut
satu tangkapan layar tambahan dari perangkat penguji yang sebenarnya. Keduanya
tidak ditutup di sini karena bukti itu belum ada, bukan karena dianggap tidak
penting.

---

## 15. Kesimpulan

1. Kandidat beta `1.2.0+3` dibangun dari commit `c30a7a9` dan lulus tiga gate
   mutu: 81 berkas rapi, `No issues found!`, dan 137 test lulus. Artefaknya
   berupa AAB 53,3 MB dan APK 53,69 MB, keduanya dengan sha256 tercatat.

2. Telemetry dibungkus dalam fasad dengan sink yang dapat diganti, sehingga
   widget test berjalan tanpa Firebase dan kegagalan pengiriman tidak pernah
   menghentikan aplikasi. Kenaikan jumlah test dari 97 menjadi 137 seluruhnya
   berasal dari empat berkas test baru untuk lapisan ini.

3. Crashlytics terbukti menerima laporan error non-fatal, dibuktikan dengan
   rantai log dari `Persisting non-fatal event` sampai `Status Code: 200` dari
   server. Event Analytics `beta_feedback_sent` terbukti terkirim dari build
   beta maupun build verifikasi, dengan parameter `comment_length_bucket=short`
   dan tanpa satu kata pun dari teks yang diketik penguji.

4. Rilis `1fbv8cktj7ep8` terdistribusi ke grup `beta-testers` berisi satu
   penguji. Bukti dari server menunjukkan grup memuat satu rilis, dan tangkapan
   layar halaman penguji menunjukkan `1.2.0 (3)` dengan catatan rilis yang sama
   kata per kata dengan yang dikirim lewat `PATCH`. ID operation unggahan sama
   dengan sha256 APK, sehingga berkas yang diterima server terbukti sama dengan
   berkas yang diuji.

5. Delapan skenario penggunaan berjalan sesuai harapan pada emulator Android 17
   API 37. Perbandingan isi `libapp.so` membuktikan penanda layar diagnostik 0
   dari 4 pada build beta dan 4 dari 4 pada build verifikasi, sehingga layar uji
   tidak sekadar tersembunyi, melainkan tidak ada di biner.

6. Keputusannya adalah lanjut ke beta terbatas dan menahan rilis publik. Empat
   syarat harus ditutup lebih dulu: signing produksi, izin `AD_ID`, berkas
   simbol, dan uji pada perangkat fisik termasuk satu crash fatal. Batas yang
   masih terbuka adalah bukti pemasangan dari tautan App Distribution dan bukti
   undangan sampai ke alamat penguji yang diundang, keduanya dicatat sebagai
   pekerjaan lanjutan, bukan sebagai hal yang sudah selesai.

---

## 16. Lampiran

### 16.1 Perintah yang digunakan

```bash
# Gate yang sama dengan workflow
dart format --output=none --set-exit-if-changed .
flutter analyze --fatal-infos
flutter test

# Build kandidat beta
flutter build appbundle --release
flutter build apk --release

# Build verifikasi, hanya untuk membuktikan telemetry
flutter build apk --release --dart-define=TELEMETRY_SELFTEST=true

# Bukti rilis
node tool/release/collect.mjs
node tool/release/sanitize.mjs
node tool/release/compare-apk.mjs <beta.apk> <verify.apk>
node tool/release/render.mjs
node tool/release/screenshots.mjs

# Bukti distribusi, dibaca ulang dari server
FIREBASE_ACCESS_TOKEN=<token> node tool/release/distribution.mjs verify
```

### 16.2 Berkas keluaran

| Berkas | Isi |
| :--- | :--- |
| `tool/release/results/version.txt` | Perbandingan versi `pubspec.yaml` dan `app_info.dart` |
| `tool/release/results/commit.txt` | Commit, cabang, dan daftar berkas tidak bersih |
| `tool/release/results/gates.json` | Hasil dan durasi tiga gate |
| `tool/release/results/artifacts.json` | Ukuran dan sha256 AAB serta APK |
| `tool/release/results/manifest.txt` | Keluaran `aapt2 dump badging` |
| `tool/release/results/apk-compare.txt` | Perbandingan string `libapp.so` dua build |
| `tool/release/results/distribution.txt` | Rilis, grup, dan penguji yang dibaca dari server |
| `tool/release/results/crashlytics.clean.txt` | Log Crashlytics setelah disamarkan |
| `tool/release/results/analytics.clean.txt` | Log Analytics build verifikasi setelah disamarkan |
| `tool/release/results/analytics-beta.clean.txt` | Log Analytics build beta setelah disamarkan |
| `tool/release/results/device.txt` | Perangkat uji dan paket terpasang |
| `tool/release/results/summary.json` | Ringkasan seluruh bukti |

### 16.3 Tautan

| Hal | Tautan |
| :--- | :--- |
| CI run untuk commit puncak | <https://github.com/RizkiHadiono/244107020198-mobile-course/actions/runs/46174423877> |
| Rilis di Firebase Console | <https://console.firebase.google.com/project/campus-notify-4a9ca/appdistribution/app/android:com.example.week14_deployment_monitoring/releases/1fbv8cktj7ep8> |
| Halaman penguji | <https://appdistribution.firebase.google.com/testerapps/1:1000454076185:android:d3a70dc1027e4d6bbaf788/releases/1fbv8cktj7ep8> |

### 16.4 Dokumen pendukung

| Dokumen | Isi |
| :--- | :--- |
| [`docs/release-report.md`](docs/release-report.md) | Laporan rilis beta, termasuk keputusan go/no-go |
| [`docs/telemetry.md`](docs/telemetry.md) | Daftar tertutup data yang dikirim dan tidak |
| [`docs/langkah-berikutnya.md`](docs/langkah-berikutnya.md) | Pekerjaan manual dan celah yang perlu ditutup |
