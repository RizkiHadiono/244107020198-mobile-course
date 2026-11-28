# Laporan Rilis Beta: Clean Notes 1.2.0+3

**Mata Kuliah:** Pemrograman Mobile
**Nama:** Mokhamad Rizki Hadiono Singgih
**NIM:** 244107020198
**Kelas:** TI-3G
**Prodi:** D-IV Teknik Informatika, Politeknik Negeri Malang
**Tanggal rilis kandidat:** 28 November 2026

---

## 1. Ringkasan

Kandidat beta **Clean Notes 1.2.0+3** dibangun dari commit `c30a7a9`, lulus tiga
gate mutu, dan menghasilkan dua artefak: AAB 53,3 MB untuk jalur Play Console
dan APK 53,69 MB untuk penguji. Aplikasi dipasang pada emulator, diuji melalui
delapan skenario penggunaan, dan mengirimkan satu error non-fatal ke Crashlytics
serta dua event Analytics ke server Google.

| Hal | Nilai |
| :--- | :--- |
| Versi | `1.2.0+3` |
| Commit | `c30a7a96f98a753033bd59825a3beced5ca4a3e6` |
| AAB | 53,3 MB, `b792aca7d75bc807...` |
| APK | 53,69 MB, `979ea25b65e4989c...` |
| Gate | format, analyze, test: 3 lulus, 0 gagal |
| Test | 137 lulus |
| Perangkat uji | Emulator `sdk_gphone16k_x86_64`, Android 17 (API 37) |
| Keputusan | **Lanjut ke beta terbatas**, dengan empat syarat yang harus ditutup sebelum rilis publik |

Angka di tabel ini bukan diketik manual. Semuanya dibaca dari berkas hasil oleh
`tool/release/collect.mjs`, dan versi di `pubspec.yaml` dicocokkan dengan
`lib/core/app_info.dart` sebelum laporan boleh ditulis.

---

## 2. Kriteria diterima dan cara membuktikannya

Codelab menetapkan lima keluaran. Tabel ini memetakan tiap keluaran ke bukti
yang benar-benar dapat diperiksa, bukan ke pernyataan bahwa pekerjaan selesai.

| Kriteria | Cara dibuktikan | Status |
| :--- | :--- | :--- |
| Kandidat beta dengan versi, build number, commit, AAB, dan hasil pemeriksaan | `tool/release/results/version.txt`, `commit.txt`, `gates.json`, `artifacts.json` | Terpenuhi |
| Distribusi ke penguji dan uji pada perangkat | Firebase App Distribution: rilis `1fbv8cktj7ep8`, grup `beta-testers`, 1 penguji, halaman penguji menampilkan `1.2.0 (3)`. Lalu instalasi dan pengujian pada emulator | Terpenuhi, dengan dua batas di bagian 4.5 |
| Crashlytics menerima laporan | Rantai `adb logcat` sampai `Status Code: 200` dari server Crashlytics | Terpenuhi |
| Satu event Analytics non-sensitif | Event `beta_feedback_sent` pada log `FA-SVC`, tanpa teks yang diketik penguji | Terpenuhi |
| `docs/release-report.md` berisi bukti, temuan, dampak, keputusan, langkah berikutnya | Dokumen ini | Terpenuhi |

Kata "dengan dua batas" pada baris distribusi bukan kehati-hatian berlebihan.
Server membuktikan rilis terkirim ke grup, dan tangkapan layar membuktikan
halaman penguji menampilkannya. Yang belum terbukti adalah pemasangan dari
tautan itu dan bahwa undangan sampai ke alamat penguji yang diundang. Alasannya
dijelaskan apa adanya di bagian 4.5.

---

## 3. Kandidat rilis

### 3.1 Versi dan commit

Versi tertulis di dua tempat, dan keduanya harus sama. Pemeriksaan ini berjalan
otomatis supaya angka di laporan tidak pernah berbeda dari angka di aplikasi.

<img src="../screenshots/release-version.png" width="760" alt="Pemeriksaan versi pubspec dan app_info">

Kandidat dibangun dari commit yang tercatat, bukan dari working tree yang belum
di-commit. Commit yang dilaporkan adalah commit terakhir yang menyentuh kode,
bukan sekadar HEAD: commit sesudahnya hanya menambah berkas bukti, dan menyebut
commit itu sebagai commit rilis akan menyesatkan karena kode di dalam APK tidak
berubah olehnya.

<img src="../screenshots/release-commit.png" width="760" alt="Commit rilis, cabang, dan status berkas">

Baris `perubahan kode` dihitung di luar folder bukti (`tool/release/results/`
dan `screenshots/`). Alasannya: kedua folder itu ditulis oleh skrip bukti
sendiri, sehingga kalau ikut dihitung hasilnya selalu "kotor" dan angkanya
bergerak setiap kali skrip dijalankan. Yang dilaporkan adalah perubahan pada
kode dan dokumentasi, karena itulah yang menentukan apakah artefak masih
mewakili sumbernya.

### 3.2 Artefak

Dua artefak dibangun dari commit yang sama. AAB adalah format yang diminta Play
Console. APK dipakai karena App Distribution menerimanya dan karena APK dapat
dipasang langsung lewat `adb` pada perangkat uji.

<img src="../screenshots/release-artifacts.png" width="760" alt="Ukuran dan sha256 AAB serta APK">

Hash SHA-256 dicatat agar artefak yang diuji dapat dibuktikan sama dengan
artefak yang diserahkan. Pemeriksaan ini bukan formalitas: pada proses
penyusunan laporan ini, APK di folder `build/` pernah tertimpa build verifikasi,
dan hash yang berbeda langsung menunjukkan bahwa berkas yang ada bukan kandidat
beta. Artefak beta dipulihkan dari salinan, hash dicocokkan ulang, lalu
pengumpulan bukti diulang.

### 3.3 Gate mutu

Tiga gate dijalankan pada kandidat yang sama sebelum artefak dinyatakan siap.

<img src="../screenshots/release-gates.png" width="760" alt="Hasil gate format, analyze, dan test">

| Gate | Perintah | Hasil |
| :--- | :--- | :--- |
| format | `dart format --output=none --set-exit-if-changed .` | Lulus |
| analyze | `flutter analyze --fatal-infos` | Lulus, 0 temuan |
| test | `flutter test` | Lulus, 137 test |

`--fatal-infos` dipakai supaya info level pun menggagalkan gate. Tanpa flag itu,
`flutter analyze` dapat keluar dengan kode 0 walaupun ada catatan yang
seharusnya dibersihkan.

### 3.4 Isi manifest APK

Manifest diperiksa dengan `aapt2 dump badging`, bukan dengan membaca berkas
sumber. Yang diperiksa adalah APK yang benar-benar akan dipasang penguji.

<img src="../screenshots/release-manifest.png" width="760" alt="Isi manifest APK release">

Dua hal penting dari keluaran ini. Pertama, `versionCode='3'` dan
`versionName='1.2.0'` cocok dengan `pubspec.yaml`. Kedua, selain
`android.permission.INTERNET` yang memang dibutuhkan, ada izin tambahan yang
tidak ditulis di manifest sumber, yaitu `AD_ID` dan `ACCESS_ADSERVICES_AD_ID`.
Izin itu disisipkan oleh library Firebase Analytics. Temuan ini dibahas di
bagian 8 dan sudah dicatat di `docs/langkah-berikutnya.md`.

---

## 4. Distribusi ke penguji

Rilis diunggah ke Firebase App Distribution lewat REST API resmi, bukan lewat
`firebase appdistribution:distribute`. Alasannya praktis: CLI Firebase
memerlukan login interaktif yang membuka peramban, dan alur itu tidak dapat
diselesaikan di mesin ini. REST API memberi hasil yang sama, dan justru lebih
baik untuk bukti karena setiap respons dapat disimpan apa adanya.

<img src="../screenshots/release-distribution.png" width="760" alt="Bukti distribusi Firebase App Distribution">

### 4.1 Yang tercatat di server

Isi tabel ini dibaca ulang dari server lewat `distribution.mjs verify`, bukan
disalin dari catatan pengembang. Perbedaannya penting: catatan dapat keliru,
respons server tidak.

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

### 4.2 Urutan pemanggilan

Distribusi tidak terjadi dalam satu perintah. Empat panggilan berurutan, dan
setiap langkah dapat gagal sendiri:

| # | Panggilan | Hasil |
| ---: | :--- | :--- |
| 1 | `POST /v1/projects/{n}/groups` | Grup `beta-testers` dibuat |
| 2 | `POST /upload/v1/.../releases:upload` | Operation dengan ID sama dengan sha256 APK |
| 3 | `PATCH /v1/{release}?updateMask=releaseNotes.text` | Catatan rilis tersimpan |
| 4 | `POST /v1/{release}:distribute` | Rilis dikirim ke grup dan penguji |

Langkah 2 menarik untuk dicatat. ID operation yang dikembalikan server adalah
`979ea25b65e4989cb377cb02fd8124ac100baae17b13a04d871d446aa9ab361c`, yaitu
sha256 APK yang dibangun di bagian 3.2. Artinya berkas yang diterima server
sama persis dengan berkas yang diuji, dan kesamaan itu dibuktikan oleh server,
bukan oleh pencatatan lokal.

### 4.3 Kendala yang ditemui

Tiga hal menghambat, dan semuanya perlu dicatat karena memengaruhi cara bukti
ini diperoleh.

**Pertama, login CLI tidak dapat diselesaikan.** `firebase login` mencetak
tautan yang terikat pada proses yang mencetaknya. Proses itu berakhir sebelum
kode sempat dimasukkan, sehingga server menjawab `Unable to verify client`.
Percobaan berikutnya juga gagal karena tautan yang sama tidak dapat dipakai
ulang.

**Kedua, token dari Cloud Shell memerlukan quota project.** Panggilan pertama
ditolak dengan `403 SERVICE_DISABLED`, walaupun API-nya sudah aktif. Pesan
galatnya menyebut quota project yang tidak disetel. Penyebabnya, token dari
`gcloud auth print-access-token` tidak membawa penanda proyek penagihan kuota.
Menambahkan header `x-goog-user-project: campus-notify-4a9ca` menyelesaikannya.
Tanpa membaca pesan galat itu dengan teliti, kendalanya mudah disalahartikan
sebagai masalah izin.

**Ketiga, `groups:batchJoin` ditolak `404`** walaupun grupnya ada dan dapat
dibaca dengan `GET` pada detik yang sama. Karena itu penambahan penguji
dilakukan lewat `testerEmails` pada panggilan `distribute`, dan hasilnya
terbukti benar: daftar penguji proyek memuat alamat tersebut dengan
`lastActivityTime` sesaat setelah distribusi.

### 4.4 Bukti dari sisi penguji

Sisi server sudah terbukti di bagian 4.1. Sisi penguji dibuktikan dengan
tangkapan layar halaman App Distribution yang dibuka dari perangkat, beberapa
jam setelah distribusi.

<img src="../screenshots/distribution-tester-01.png" width="320" alt="Halaman penguji App Distribution menampilkan rilis 1.2.0 (3)">

Yang terbaca dari gambar itu, dicocokkan dengan keadaan di server:

| Hal | Nilai pada layar | Cocok dengan server |
| :--- | :--- | :--- |
| Nama aplikasi | Clean Notes | ya |
| Package | `com.example.week14_deployment_monitoring` | ya |
| Versi | `1.2.0 (3)` | ya, `1.2.0+3` |
| Label | Terbaru | ya, hanya ada satu rilis |
| Waktu rilis | 29 Nov 2026 01.03.08 | `2026-11-28T18:03:08Z`, selisih 7 jam karena zona waktu perangkat |
| Catatan rilis | teks yang sama kata per kata | ya, hasil `PATCH` pada bagian 4.2 |
| Tombol | Download | tersedia |

Kecocokan catatan rilis adalah bagian yang paling meyakinkan. Teks itu tidak
diketik di halaman, melainkan dikirim lewat `PATCH` pada 28 November 18:03 UTC.
Halaman penguji yang menampilkan teks yang sama berarti halaman itu membaca
rilis yang sama, bukan rilis lain.

### 4.5 Yang masih belum terbukti

Dua hal, dan keduanya perlu disebut karena gambar di atas mudah dibaca sebagai
bukti yang lebih kuat daripada kenyataannya.

**Pertama, pemasangan belum terbukti.** Tombol `Download` terlihat, tetapi tidak
ada bukti unduhan selesai dan aplikasi dibuka dari situ. Pengujian pada bagian 5
memakai `adb` dengan APK yang hash-nya sama, bukan tautan undangan.

**Kedua, akun yang tampil bukan alamat penguji yang diundang.** Baris `Kontak`
menampilkan `rizkihadiono95@gmail.com`, yaitu akun pemilik proyek, sedangkan
penguji yang diundang adalah `rizkihadiono2@gmail.com`. Halaman penguji memang
dapat dibuka pemilik proyek. Karena itu gambar ini membuktikan halaman penguji
dan rilisnya berfungsi, belum membuktikan undangan sampai ke alamat penguji
tersebut.

Dengan begitu batasnya menyempit tetapi belum hilang. Yang sudah terbukti:
rilis terkirim ke grup, halaman penguji menampilkannya dengan versi dan catatan
yang benar, dan berkasnya tersedia untuk diunduh. Yang belum terbukti: satu
penguji menerima undangan, memasang, dan membuka aplikasi dari tautan itu.

Uji perangkat dan distribusi tetap dua hal terpisah. Uji perangkat membuktikan
aplikasi berjalan, distribusi membuktikan aplikasi sampai ke tangan penguji.
Laporan ini tidak menyatukan keduanya menjadi satu klaim.

---

## 5. Hasil uji pada perangkat

### 5.1 Perangkat

Pengujian dilakukan pada emulator, bukan perangkat fisik. Perbedaan itu penting
dan tidak disembunyikan.

<img src="../screenshots/device-test.png" width="760" alt="Perangkat uji dan paket terpasang">

Paket yang terpasang adalah `versionName=1.2.0` dengan `versionCode=3`, yaitu
build yang sama dengan artefak di bagian 3.2. Waktu pemasangan tercatat,
sehingga urutan kejadian dapat direkonstruksi.

### 5.2 Skenario dan hasil

Delapan skenario dijalankan pada build beta yang sesungguhnya, yaitu APK tanpa
flag verifikasi. Setiap tangkapan layar diambil dari perangkat, bukan dari
emulator UI di komputer.

| # | Skenario | Harapan | Hasil | Bukti |
| ---: | :--- | :--- | :--- | :--- |
| 1 | Buka aplikasi setelah instalasi bersih | Layar masuk tampil | Sesuai | <img src="../screenshots/test-01-masuk.png" width="320" alt="Layar masuk"> |
| 2 | Masuk dengan akun uji | Daftar catatan kosong tampil | Sesuai | <img src="../screenshots/test-02-daftar-kosong.png" width="320" alt="Daftar kosong"> |
| 3 | Buat catatan baru | Dialog terisi dan dapat disimpan | Sesuai | <img src="../screenshots/test-03-dialog-baru.png" width="320" alt="Dialog catatan baru"> |
| 4 | Simpan catatan lalu buka ulang aplikasi | Catatan tetap ada | Sesuai | <img src="../screenshots/test-04-catatan-tersimpan.png" width="320" alt="Catatan tersimpan"> |
| 5 | Cari kata kunci `beta` | Catatan ditemukan | Sesuai | <img src="../screenshots/test-05-pencarian.png" width="320" alt="Hasil pencarian"> |
| 6 | Buka menu tambahan | Hanya ada Kirim umpan balik | Sesuai | <img src="../screenshots/test-06-menu-beta.png" width="320" alt="Menu build beta"> |
| 7 | Isi dan kirim umpan balik | Dialog menyebut versi build | Sesuai | <img src="../screenshots/test-07-umpan-balik.png" width="320" alt="Dialog umpan balik"> |
| 8 | Setelah umpan balik dikirim | Dialog tertutup, aplikasi tetap berjalan | Sesuai | <img src="../screenshots/test-08-setelah-kirim.png" width="320" alt="Setelah umpan balik dikirim"> |

Skenario 4 diuji dengan menutup paksa aplikasi lewat `am force-stop`, lalu
membukanya kembali. Catatan tetap ada, yang berarti penyimpanan lokal bekerja
seperti yang dirancang pada Week 5.

Skenario 7 dan 8 juga memverifikasi klaim privasi. Dialog menyebut nomor build
`1.2.0+3`, dan teks yang diketik penguji tidak ikut ke mana pun. Pembuktiannya
ada di bagian 7.

### 5.3 Bukti bahwa layar uji tidak ikut ke build beta

Build beta dan build verifikasi memakai kode yang sama, dibedakan hanya oleh
`--dart-define`. Karena itu perlu dibuktikan bahwa layar diagnostik benar-benar
hilang dari biner, bukan sekadar tombolnya disembunyikan.

<img src="../screenshots/release-apk-compare.png" width="760" alt="Perbandingan string pada libapp.so kedua build">

Pemeriksaan dilakukan pada `lib/libapp.so` di dalam APK, tempat kode Dart
dikompilasi. Empat penanda layar diagnostik tidak ditemukan di build beta dan
ditemukan di build verifikasi. Empat penanda fitur umpan balik ditemukan di
kedua build, sesuai rancangan, karena fitur itu memang untuk penguji.

Layar yang hanya ada pada build verifikasi dipakai untuk membuktikan jalur
telemetry, dan sengaja diberi nama berbeda agar tidak tertukar dengan bukti
pengujian beta.

| Layar | Hanya di build verifikasi | Bukti |
| :--- | :--- | :--- |
| Diagnostik telemetry | Ya | <img src="../screenshots/verify-01-diagnostik.png" width="320" alt="Layar diagnostik"> |
| Konfirmasi error non-fatal | Ya | <img src="../screenshots/verify-02-nonfatal.png" width="320" alt="Konfirmasi error non-fatal"> |

---

## 6. Bukti Crashlytics

Yang diuji adalah error non-fatal, yaitu kesalahan yang ditangani aplikasi
sehingga aplikasi tetap berjalan. Jenis ini lebih sulit dibuktikan daripada
crash, karena tidak ada proses yang mati dan tidak ada dialog sistem yang bisa
difoto. Bukti yang tersedia adalah jejak pengiriman.

<img src="../screenshots/telemetry-crashlytics.png" width="760" alt="Rantai log pengiriman laporan Crashlytics">

Rantai itu dibaca berurutan, dan setiap baris menjawab pertanyaan berbeda:

| Baris log | Yang dibuktikan |
| :--- | :--- |
| `Initializing Firebase Crashlytics 21.1.0` | SDK menyala pada build ini, bukan pada build lain |
| `Persisting non-fatal event` | Error dari layar diagnostik masuk ke penyimpanan Crashlytics |
| `Finalizing report for session` | Laporan disusun saat sesi ditutup |
| `enqueued to DataTransport` | Laporan masuk antrean pengiriman, bukan hanya tersimpan |
| `Making request to ... batchlog` | Aplikasi benar-benar mengirim permintaan HTTP |
| `Status Code: 200` | Server Crashlytics menerima laporan |

Baris terakhir adalah yang paling penting. Tanpa `Status Code: 200`, yang
dimiliki hanya catatan lokal bahwa aplikasi berniat mengirim. Dengan baris itu,
penerimaan di sisi server ikut terbukti.

Perlu dicatat cara memperolehnya, karena ini bukan hal sepele. Crashlytics hanya
mengirim laporan setelah sesi sebelumnya ditutup. Karena itu urutannya: picu
error, tutup paksa aplikasi, buka kembali, lalu tunggu sekitar 20 detik. Pada
percobaan pertama, log dibersihkan sebelum aplikasi dibuka ulang, sehingga baris
`Persisting non-fatal event` hilang dan rantainya tidak utuh. Percobaan diulang
tanpa membersihkan log di tengah jalan, dan hasilnya seperti gambar di atas.

---

## 7. Bukti Analytics dan batas privasi

Event yang dipakai adalah `beta_feedback_sent`, dikirim saat penguji menekan
**Kirim** pada dialog umpan balik. Event ini dipilih karena dipicu tindakan
nyata penguji, bukan tindakan otomatis seperti `first_open` yang akan terkirim
sendiri tanpa membuktikan apa pun tentang aplikasi.

<img src="../screenshots/telemetry-analytics.png" width="760" alt="Event Analytics pada log FA-SVC">

Ada dua event pada gambar. `beta_feedback_sent` berasal dari build beta, dan
`telemetry_selftest` hanya dapat berasal dari build verifikasi karena namanya
tidak ada di biner build beta. Keduanya membawa `build_label` atau `screen_name`
yang berbeda, sehingga asal tiap event dapat dibedakan.

Parameter yang ikut terkirim hanya empat:

| Parameter | Nilai pada pengujian | Sifat |
| :--- | :--- | :--- |
| `screen_name` | `notes` | Konstanta di kode |
| `has_note_selected` | `0` | Boolean |
| `comment_length_bucket` | `short` | Salah satu dari empat nilai tetap |
| `ga_screen_class` | `MainActivity` | Diisi SDK |

Teks yang diketik penguji pada pengujian ini adalah "Tombol simpan agak kecil di
layar kecil". Setelah event terkirim, log diperiksa untuk setiap kata di
kalimat itu. Hasilnya nol kemunculan. Pemeriksaan yang sama dilakukan untuk kata
dari catatan uji, "Rapat studi kasus beta", juga nol kemunculan.

Panjang komentar tetap terkirim, tetapi hanya sebagai kelompok. Nilai `short`
berarti panjangnya antara 1 dan 39 karakter. Kelompok itu cukup untuk menilai
apakah penguji mau menulis, dan tidak cukup untuk merekonstruksi tulisannya.

### 7.1 Penyamaran log

Log mentah memuat penanda perangkat yang tidak perlu dipublikasikan: Firebase
installation ID, Crashlytics install ID, session ID, dan ID layar Analytics.
`tool/release/sanitize.mjs` menyamarkan semuanya sebelum log dirender menjadi
gambar.

Hasil pemeriksaan pada tiga berkas log:

| Hal | Nilai |
| :--- | :--- |
| Penanda sensitif ditemukan di log mentah | 48 |
| Penanda yang lolos ke berkas bersih | 0 |
| Berkas yang diproses | 3 (`crashlytics`, `analytics`, `analytics-beta`) |

Skrip ini tidak hanya menyamarkan, tetapi juga memeriksa ulang keluarannya
sendiri. Bila satu penanda lolos, skrip keluar dengan kode bukan nol dan proses
render dihentikan. Jadi kegagalan penyamaran tidak dapat lewat diam-diam.

Yang sengaja tidak disamarkan: nama event, nama parameter, versi SDK, stempel
waktu, dan nama package. Semuanya diperlukan untuk membaca bukti, dan tidak ada
yang mengidentifikasi orang.

---

## 8. Temuan, dampak, dan keputusan

### 8.1 Temuan

| # | Temuan | Bukti | Dampak |
| ---: | :--- | :--- | :--- |
| 1 | APK ditandatangani sertifikat debug (`CN=Android Debug`) | `apksigner verify --print-certs` | Play Console menolak APK ini. Sertifikat debug juga berbeda antar mesin, sehingga build dari komputer lain tidak dikenali sebagai aplikasi yang sama |
| 2 | Izin `AD_ID` dan `ACCESS_ADSERVICES_AD_ID` ikut ke APK | `aapt2 dump badging` | Formulir keamanan data Play Console harus menyatakan penggunaan advertising ID, padahal aplikasi tidak memakainya |
| 3 | `Mapping file ID is: null` pada log Crashlytics | `adb logcat` | Stack trace di dashboard belum dapat dibaca sebagai nama fungsi. Laporan crash tetap masuk, tetapi sulit ditindaklanjuti |
| 4 | Pengujian hanya pada emulator | `device.txt` | Perilaku pada perangkat fisik, termasuk keyboard, gestur, dan performa, belum terbukti |
| 5 | Crash fatal belum diuji | Catatan di `langkah-berikutnya.md` | Jalur pelaporan crash fatal belum terbukti bekerja pada build ini |
| 6 | Belum ada App Check | `langkah-berikutnya.md` | Siapa pun yang memegang `google-services.json` dapat mengirim event ke proyek yang sama |
| 7 | Keyboard menutupi tombol masuk pada layar kecil | Pengamatan saat pengujian | Pengguna harus menutup keyboard lebih dulu. Bukan kegagalan fungsi, tetapi mengurangi kenyamanan |
| 8 | Pemasangan dari tautan App Distribution belum terbukti | Tangkapan layar halaman penguji menunjukkan tombol `Download`; tidak ada bukti unduhan selesai. Baris `Kontak` juga menampilkan akun pemilik proyek, bukan alamat penguji yang diundang | Rantai distribusi terbukti sampai halaman unduhan, belum sampai aplikasi terbuka di perangkat penguji. Lihat bagian 4.5 |

Temuan 1 sampai 3 baru terlihat karena bukti diperiksa pada tingkat artefak dan
log, bukan hanya dari tampilan aplikasi. Ketiganya tidak akan muncul dari
pengujian manual biasa.

### 8.2 Dampak

Temuan 1 dan 2 menghalangi jalur Play Console, tetapi tidak menghalangi App
Distribution. Karena itu beta masih dapat diserahkan ke penguji terbatas,
sementara rilis publik ditahan.

Temuan 3 tidak menghalangi pengujian, tetapi melemahkan nilai monitoring. Laporan
crash yang tidak terbaca hanya memberi tahu bahwa ada masalah, bukan di mana
masalahnya. Untuk beta terbatas ini masih dapat diterima karena jumlah penguji
sedikit dan mereka dapat melapor langsung. Untuk rilis publik, ini harus
diperbaiki lebih dulu.

Temuan 4 dan 5 membatasi kesimpulan. Yang dapat dikatakan adalah aplikasi
berjalan benar pada emulator Android 17. Yang belum dapat dikatakan adalah
aplikasi nyaman dipakai di perangkat sungguhan.

### 8.3 Keputusan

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

## 9. Penggunaan AI dan cara verifikasinya

### 9.1 Bagian yang dikerjakan bersama AI

| Bagian | Peran AI | Peran saya |
| :--- | :--- | :--- |
| Fasad `Telemetry` dan sink yang dapat diganti | Mengusulkan bentuk antarmuka agar widget test tidak memerlukan Firebase | Memutuskan pemisahan ini perlu, lalu memeriksa bahwa test benar-benar berjalan tanpa Firebase |
| `analytics_events.dart` | Menyusun daftar event dan aturan parameter | Menetapkan bahwa teks umpan balik tidak boleh dikirim, dan memeriksa setiap parameter |
| Skrip `sanitize.mjs`, `compare-apk.mjs`, `collect.mjs` | Menulis kerangka dan aturan | Menjalankan, menemukan kebocoran penanda, dan meminta aturan ditambah |
| `docs/telemetry.md` | Menyusun tabel data yang dikirim dan tidak | Memeriksa tabel terhadap manifest APK, dan menemukan bahwa klaim soal advertising ID tidak akurat |
| Teks laporan ini | Membantu menyusun kalimat | Memastikan setiap angka berasal dari berkas hasil, bukan dari ingatan |

### 9.2 Cara saran AI diperiksa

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

### 9.3 Kesalahan yang saya temukan pada hasil AI

Tiga kesalahan nyata, semuanya ditemukan karena bukti diperiksa:

| Kesalahan | Cara ditemukan | Perbaikan |
| :--- | :--- | :--- |
| Skrip penyamaran melaporkan "0 penanda disamarkan" padahal log berisi ID | Angka nol tidak masuk akal untuk logcat yang penuh sesi | Hitungan dipindah ke seluruh log mentah, bukan hanya baris yang lolos saringan |
| Satu session ID lolos karena polanya tidak tercakup | Pemeriksaan ulang keluaran menemukan sisa | Aturan `appQualitySessionId` dan `ga_previous_id` ditambahkan |
| Kalimat kesimpulan `compare-apk.mjs` menyebut "8 dari 8 penanda layar diagnostik", padahal 4 di antaranya penanda umpan balik | Dibaca ulang saat menyusun laporan | Kesimpulan dipisah menjadi dua baris dengan penyebut yang benar: diagnostik 0/4 dan 4/4, umpan balik 4/4 dan 4/4 |

Kesalahan ketiga penting dicatat karena menunjukkan jenis kesalahan yang paling
mudah lolos: bukan angka yang salah, melainkan label yang salah pada angka yang
benar.

---

## 10. Keterbatasan dan langkah berikutnya

### 10.1 Keterbatasan yang diakui

| Keterbatasan | Sejauh mana berlaku |
| :--- | :--- |
| Pengujian hanya pada emulator | Kesimpulan berlaku untuk Android 17 x86_64, bukan untuk perangkat fisik |
| Crash fatal belum diuji | Yang terbukti hanya jalur error non-fatal |
| Stack trace belum tersimbolkan | Laporan masuk, tetapi belum dapat dibaca sebagai nama fungsi |
| Signing masih debug | Jalur Play Console belum terbuka |
| Tidak ada tangkapan layar dashboard Firebase | Bukti penerimaan memakai log `adb` sampai `Status Code: 200`, yang membuktikan server menerima, tetapi tidak menampilkan isi dashboard. Bukti distribusi memakai respons REST API ditambah tangkapan layar halaman penguji, bukan dashboard konsol |
| App Check belum aktif | Permintaan ke Firebase belum diverifikasi berasal dari aplikasi asli |
| Pemasangan dari tautan App Distribution belum terbukti | Halaman penguji terbukti menampilkan rilis dan menyediakan tombol `Download`, tetapi unduhan selesai dan aplikasi terbuka belum terdokumentasi |

Baris kelima perlu penjelasan. Dashboard Crashlytics dan Analytics tidak
ditangkap layarnya, karena hal itu memerlukan sesi peramban pemilik proyek.
Yang dipakai sebagai gantinya adalah log perangkat yang menunjukkan permintaan
HTTP ke server Crashlytics berakhir dengan `Status Code: 200`, ditambah log
`FA-SVC` yang menunjukkan event Analytics diterima layanan Google di perangkat.
Bukti ini lebih lemah daripada tangkapan layar dashboard dalam satu hal: ia
membuktikan penerimaan, bukan bahwa data sudah tampil di halaman yang benar.
Bukti ini lebih kuat dalam hal lain: ia tidak dapat diubah setelah kejadian dan
memuat stempel waktu.

### 10.2 Langkah berikutnya

| # | Langkah | Alasan |
| ---: | :--- | :--- |
| 1 | Ganti signing release dengan keystore produksi, simpan material di secret CI | Tanpa ini, rilis publik tidak mungkin |
| 2 | Hapus izin `AD_ID` lewat `tools:node="remove"`, lalu bangun ulang dan uji | Menyelaraskan manifest dengan klaim privasi |
| 3 | Aktifkan unggahan simbol Crashlytics dan `--split-debug-info` | Agar laporan crash dapat ditindaklanjuti |
| 4 | Uji pada perangkat fisik, termasuk satu crash fatal | Melengkapi kesimpulan yang sekarang hanya berlaku untuk emulator |
| 5 | Aktifkan App Check dengan Play Integrity | Menutup penyalahgunaan kunci Firebase |
| 6 | Otomatiskan unggahan App Distribution lewat service account di CI | Menghapus langkah manual yang sekarang masih dipakai |
| 7 | Tambahkan pemeriksaan izin manifest ke pipeline | Temuan `AD_ID` ini ditemukan manual, bukan oleh pipeline |

Urutan ini disusun berdasarkan penghalang, bukan berdasarkan kemudahan. Nomor 1
sampai 3 harus selesai sebelum rilis publik dipertimbangkan. Nomor 4 sampai 7
dapat berjalan paralel.

---

## Lampiran: berkas bukti

| Berkas | Isi |
| :--- | :--- |
| `tool/release/results/version.txt` | Perbandingan versi `pubspec.yaml` dan `app_info.dart` |
| `tool/release/results/commit.txt` | Commit, cabang, dan daftar berkas tidak bersih |
| `tool/release/results/gates.json` | Hasil dan durasi tiga gate |
| `tool/release/results/artifacts.json` | Ukuran dan sha256 AAB serta APK |
| `tool/release/results/manifest.txt` | Keluaran `aapt2 dump badging` |
| `tool/release/results/apk-compare.txt` | Perbandingan string `libapp.so` dua build |
| `tool/release/results/distribution.txt` | Rilis, grup, dan penguji yang dibaca dari server |
| `screenshots/distribution-tester-01.png` | Halaman penguji App Distribution yang menampilkan rilis `1.2.0 (3)` |
| `tool/release/results/crashlytics.clean.txt` | Log Crashlytics setelah disamarkan |
| `tool/release/results/analytics.clean.txt` | Log Analytics build verifikasi setelah disamarkan |
| `tool/release/results/analytics-beta.clean.txt` | Log Analytics build beta setelah disamarkan |
| `tool/release/results/device.txt` | Perangkat uji dan paket terpasang |

Seluruh berkas di atas dihasilkan oleh skrip di `tool/release/`, bukan ditulis
manual. Untuk membuat ulang:

```bash
node tool/release/collect.mjs
node tool/release/sanitize.mjs
node tool/release/compare-apk.mjs <beta.apk> <verify.apk>
node tool/release/render.mjs
node tool/release/screenshots.mjs

# Bukti distribusi dibaca ulang dari server, bukan dari catatan lokal
FIREBASE_ACCESS_TOKEN=<token> node tool/release/distribution.mjs verify
```
