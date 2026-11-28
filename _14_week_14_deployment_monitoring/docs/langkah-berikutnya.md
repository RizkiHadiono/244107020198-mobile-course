# Pekerjaan Lanjutan

Dokumen ini mencatat apa yang **belum** selesai setelah rilis beta pertama,
agar batas antara "sudah terbukti" dan "masih diasumsikan" tetap terlihat.

---

## 1. Status saat ini

| Aspek | Status |
| :--- | :--- |
| Versi | `1.2.0+3` |
| Tag | `v1.2.0-beta.1` |
| Distribusi | Firebase App Distribution, grup `beta-testers`, rilis `1fbv8cktj7ep8` |
| Crashlytics | Terpasang, menerima error non-fatal dari build verifikasi |
| Analytics | Satu event `beta_feedback_sent` |
| Signing | masih debug keystore |

---

## 2. Pekerjaan manual yang belum selesai

| # | Pekerjaan | Mengapa belum |
| ---: | :--- | :--- |
| 1 | Ganti signing release dengan keystore produksi | Material rahasia tidak boleh masuk repository. Tanpa ini, build tidak dapat diunggah ke Play Console |
| 2 | Revoke API key Gemini lama dari Week 13 | Butuh akses akun pemilik proyek. Mengganti teks di source tidak menghapus nilai dari riwayat Git |
| 3 | Uji pada perangkat Android fisik | Praktikum ini memakai emulator. Emulator membuktikan aplikasi berjalan, bukan bahwa aplikasi nyaman dipakai di perangkat sungguhan |
| 4 | Tetapkan kebijakan retensi data Firebase | Mengikuti bawaan Firebase. Untuk produk sungguhan, ini harus diputuskan lebih dulu |
| 5 | Hapus izin `AD_ID` yang dibawa library Analytics | Belum dihapus karena mengubah manifest berarti membangun dan menguji ulang seluruh artefak. Temuan ini tercatat di laporan rilis |
| 6 | Unggah berkas simbol agar stack trace terbaca | Log build menyebut `Mapping file ID is: null`, artinya belum ada mapping R8 maupun simbol Dart yang diunggah. Tanpa itu, laporan crash hanya berisi alamat, bukan nama fungsi |

Nomor 1 adalah yang paling menghambat. Selama signing masih memakai debug
keystore, jalur distribusi yang tersedia hanya App Distribution, bukan Play
Console.

---

## 3. Celah teknis yang perlu ditutup

### 3.1 App Check

Saat ini permintaan ke Firebase belum diverifikasi berasal dari aplikasi asli.
Siapa pun yang memiliki `google-services.json` dapat mengirim event ke proyek
yang sama dari aplikasi lain.

Yang perlu ditambahkan: App Check dengan penyedia Play Integrity untuk build
rilis, dan provider debug untuk pengembangan.

### 3.2 Pemeriksaan izin manifest di CI

Temuan `INTERNET` di Week 13 ditemukan oleh tinjauan manual, bukan oleh
pipeline. Pemeriksaan yang sama masih belum otomatis.

```bash
aapt2 dump permissions build/app/outputs/flutter-apk/app-release.apk \
  | grep -q 'android.permission.INTERNET' || exit 1
```

### 3.3 Unggahan App Distribution di CI

Saat ini unggahan dilakukan manual dengan REST API dari mesin pengembang.
`tool/release/distribution.mjs` sudah memuat seluruh urutannya, jadi yang
kurang hanya kredensial. Untuk otomatis, perlu service account Firebase yang
disimpan sebagai secret, lalu langkah berikut di workflow:

```yaml
- name: Unggah ke App Distribution
  run: |
    node tool/release/distribution.mjs upload \
      --group beta-testers \
      --notes "Beta ${{ github.sha }}"
  env:
    FIREBASE_ACCESS_TOKEN: ${{ steps.auth.outputs.token }}
```

Token dari `gcloud auth print-access-token` berumur pendek dan tidak cocok
untuk CI. Yang dipakai di CI adalah service account dengan peran Firebase App
Distribution Admin, dan tokennya dibuat lewat `google-github-actions/auth`.

Belum dilakukan karena menambah rahasia baru ke repository, dan itu keputusan
pemilik proyek, bukan keputusan otomatis.

### 3.4 Bukti pemasangan oleh penguji

Halaman penguji App Distribution sudah terbukti menampilkan rilis `1.2.0 (3)`
lewat tangkapan layar di `screenshots/distribution-tester-01.png`. Yang belum
terbukti adalah langkah setelahnya: unduhan selesai, pemasangan, dan aplikasi
dibuka dari tautan itu.

Yang perlu ditambahkan agar bagian ini tuntas: tangkapan layar halaman rilis di
konsol yang menunjukkan `installationCount` lebih dari nol, atau tangkapan
layar perangkat setelah memasang dari tautan undangan. Perlu juga dipastikan
akun penguji yang membuka undangan benar-benar `rizkihadiono2@gmail.com`, karena
tangkapan layar yang ada dibuat dari akun pemilik proyek.

### 3.5 Uji crash fatal

Praktikum ini memverifikasi error non-fatal. Crash fatal diuji dengan
`FirebaseCrashlytics.instance.crash()`, yang menghentikan proses aplikasi.
Pada emulator hal itu menyulitkan pencatatan bukti berurutan, sehingga
sengaja dilewati dan dicatat sebagai batas.

Untuk rilis berikutnya, uji crash fatal sebaiknya dilakukan pada perangkat
fisik yang disiapkan khusus, dengan instruksi resmi Crashlytics.

---

## 4. Cara memperbarui versi

Versi tertulis di dua tempat dan keduanya harus berubah bersamaan:

| Tempat | Nilai sekarang |
| :--- | :--- |
| `pubspec.yaml` bagian `version` | `1.2.0+3` |
| `lib/core/app_info.dart` | `kAppVersion`, `kAppVersionName`, `kAppBuildNumber` |

`tool/release/collect.mjs` membandingkan keduanya dan berhenti bila berbeda,
sehingga versi yang keliru tidak dapat masuk ke laporan.

Aturan yang dipakai:

| Perubahan | Yang naik | Contoh |
| :--- | :--- | :--- |
| Perbaikan bug | build number | `1.2.0+3` menjadi `1.2.0+4` |
| Fitur baru | minor | `1.2.0+3` menjadi `1.3.0+4` |
| Perubahan yang merusak kompatibilitas | mayor | `1.2.0+3` menjadi `2.0.0+4` |

Setiap unggahan ke App Distribution wajib menaikkan build number, karena
penguji perlu membedakan build lama dan baru di perangkat mereka.
