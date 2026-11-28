# Telemetry: Apa yang Dikirim dan Apa yang Tidak

Dokumen ini menjawab satu pertanyaan yang paling sering ditanyakan penguji
sebelum memasang build beta: **data apa yang keluar dari perangkat saya?**

Jawabannya ditulis sebagai daftar tertutup, bukan janji umum.

---

## 1. Prinsip yang dipakai

| Prinsip | Penerapannya |
| :--- | :--- |
| Isi ketikan pengguna tidak pernah dikirim | Umpan balik disimpan lokal, hanya kelompok panjangnya yang dikirim |
| Setiap event punya definisi tertulis | Semua nama dan parameter ada di `lib/core/telemetry/analytics_events.dart` |
| Telemetry tidak boleh merusak aplikasi | Semua panggilan dibungkus `try/catch` di `Telemetry` |
| Penguji dapat membuktikan sendiri | Dialog umpan balik menyatakan secara terbuka apa yang dikirim |

---

## 2. Event Analytics yang dikirim

Hanya ada dua event. Keduanya tercatat di kode, dan test memastikan tidak ada
nama lain yang lolos.

### 2.1 `beta_feedback_sent`

Dikirim saat penguji menekan **Kirim** pada dialog umpan balik.

| Parameter | Tipe | Nilai | Alasan |
| :--- | :--- | :--- | :--- |
| `screen_name` | String | selalu `notes` | Menandai layar asal umpan balik. Konstanta, bukan judul catatan |
| `comment_length_bucket` | String | `empty`, `short`, `medium`, `long` | Mengukur seberapa banyak penguji menulis, tanpa membaca tulisannya |
| `has_note_selected` | bool | `true` atau `false` | Menilai apakah penguji sempat membuka detail catatan |

Batas kelompok panjang:

| Kelompok | Panjang |
| :--- | :--- |
| `empty` | 0 karakter |
| `short` | 1 sampai 39 karakter |
| `medium` | 40 sampai 159 karakter |
| `long` | 160 karakter atau lebih |

### 2.2 `telemetry_selftest`

Dikirim hanya dari layar diagnostik, dan layar itu hanya ada pada build yang
dibangun dengan `--dart-define=TELEMETRY_SELFTEST=true`. Build beta yang
diserahkan ke penguji tidak memuatnya.

| Parameter | Nilai |
| :--- | :--- |
| `screen_name` | selalu `diagnostics` |
| `build_label` | label build dari `--dart-define` |

---

## 3. Data yang sengaja TIDAK dikirim

| Data | Mengapa tidak dikirim |
| :--- | :--- |
| Teks umpan balik | Bisa memuat nama, email, atau keluhan pribadi. Disimpan lokal lewat `BetaFeedbackStore` |
| Judul dan isi catatan | Isi catatan adalah data pribadi pengguna. Tidak pernah menyentuh Analytics maupun Crashlytics |
| Email dan nama pengguna | Sudah tersimpan di perangkat untuk login. Tidak ada gunanya dikirim ke layanan monitoring |
| Token sesi | Rahasia. Tidak pernah dikirim ke mana pun selain penyimpanan terenkripsi lokal |
| API key Gemini | Rahasia. Disimpan di `flutter_secure_storage` |
| Lokasi perangkat | Tidak dibutuhkan untuk mengevaluasi rilis beta |
| Identifier iklan | Aplikasi tidak pernah membacanya. Tetapi library Firebase Analytics tetap mendeklarasikan izin `com.google.android.gms.permission.AD_ID` di manifest, sehingga izin itu ikut masuk ke APK. Penghapusannya belum dilakukan dan tercatat di `langkah-berikutnya.md` |

---

## 4. Yang dikirim Crashlytics

Crashlytics mengirim laporan teknis saat terjadi error:

| Data | Contoh |
| :--- | :--- |
| Stack trace | `StateError: Kesalahan uji telemetry` beserta urutan pemanggilan |
| Versi aplikasi | `1.2.0 (3)` |
| Model perangkat dan versi Android | `sdk_gphone64_x86_64`, Android 15 |
| Penanda fatal | `true` untuk crash, `false` untuk error yang ditangani |
| `reason` | teks tetap yang ditulis pengembang, mis. `telemetry_selftest` |

`reason` selalu berasal dari kode, bukan dari masukan pengguna. Tidak ada jalur
di aplikasi ini yang meneruskan teks bebas ke Crashlytics.

Crashlytics **tidak** mengirim isi catatan, email, atau token, karena tidak ada
kode yang memanggilnya dengan data tersebut. Yang dapat diperiksa: seluruh
pemanggilan `Telemetry.recordError` di repository hanya meneruskan objek error
dan stack trace.

---

## 5. Cara memverifikasi sendiri

Tiga cara, dari yang paling mudah:

1. **Baca kode.** Seluruh titik pengiriman ada di
   `lib/core/telemetry/telemetry.dart` dan
   `lib/features/notes/presentation/widgets/beta_feedback_dialog.dart`.
2. **Jalankan test.** `flutter test test/widget/beta_feedback_dialog_test.dart`
   memeriksa bahwa teks yang diketik tidak muncul di parameter event, walaupun
   teks itu berisi alamat email.
3. **Periksa logcat.** Pada build debug, jalankan
   `adb logcat -s FA FA-SVC flutter` lalu kirim umpan balik. Yang terlihat hanya
   nama event dan parameternya, tanpa teks.

---

## 6. Batas yang diakui

| Batas | Keterangan |
| :--- | :--- |
| Firebase Analytics mengirim data agregat perangkat | Model perangkat dan versi OS tetap terkirim oleh SDK, di luar kendali aplikasi |
| Bukti penerimaan berasal dari log perangkat | Yang tersedia adalah log `FA-SVC` dan `Status Code: 200`, bukan tangkapan layar dashboard. Keduanya membuktikan penerimaan, bukan bahwa data sudah tampil di halaman yang benar |
| Belum ada App Check | Permintaan ke Firebase belum diverifikasi berasal dari aplikasi asli. Tercatat di `langkah-berikutnya.md` |
| Belum ada kebijakan retensi tertulis | Data mengikuti bawaan Firebase. Untuk produk sungguhan, kebijakan retensi perlu ditetapkan lebih dulu |
| Izin `AD_ID` masih ada di APK | Disisipkan library Analytics, bukan oleh kode aplikasi. Belum dihapus, dan tercatat di `langkah-berikutnya.md` |
