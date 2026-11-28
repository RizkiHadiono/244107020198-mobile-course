# Week 14: Deployment & Monitoring

**Mata Kuliah:** Pemrograman Mobile
**Nama:** Mokhamad Rizki Hadiono Singgih
**NIM:** 244107020198
**Kelas:** TI-3G
**Prodi:** D-IV Teknik Informatika, Politeknik Negeri Malang

---

## Ringkasan

Folder ini adalah kelanjutan proyek catatan dari Week 13, dengan fokus baru:
**menyerahkan build beta ke penguji dan memantau apa yang terjadi setelahnya**.
Pekerjaan yang dilakukan:

1. Menaikkan versi menjadi `1.2.0+3` dan menyiapkan kandidat rilis yang dapat
   ditelusuri lewat commit, tag, dan hash AAB.
2. Menyambungkan aplikasi ke Firebase, lalu memasang Crashlytics untuk
   menangkap error fatal dan asinkron.
3. Menambahkan satu event Analytics non-sensitif, `beta_feedback_sent`, yang
   dipicu aksi nyata penguji dan tidak pernah memuat teks yang diketik.
4. Mendistribusikan build lewat Firebase App Distribution, lalu menguji alur
   utama pada perangkat.
5. Menulis [`docs/release-report.md`](docs/release-report.md) berisi bukti
   distribusi, hasil uji, temuan, dampak, keputusan, dan langkah berikutnya.

## Ketentuan codelab yang dipenuhi

| Ketentuan codelab | Implementasi | Bukti |
| :--- | :--- | :--- |
| Kandidat beta dengan versi, build, commit, AAB, hasil pemeriksaan | `pubspec.yaml` versi `1.2.0+3`, AAB release, `tool/release/results/` | `release-version.png`, `release-commit.png`, `release-artifacts.png` |
| Distribusi ke Internal testing atau App Distribution dan uji perangkat | Firebase App Distribution: rilis `1fbv8cktj7ep8`, grup `beta-testers`, 1 penguji. Halaman penguji terbukti menampilkan `1.2.0 (3)`. Instalasi uji lewat adb | `release-distribution.png`, `distribution-tester-01.png`, `test-*.png` |
| Crashlytics dan satu event Analytics non-sensitif, verifikasi dashboard | `recordFlutterFatalError`, `PlatformDispatcher.onError`, event `beta_feedback_sent` | `telemetry-crashlytics.png`, `telemetry-analytics.png` |
| `docs/release-report.md` | Laporan lengkap 10 bagian | [`docs/release-report.md`](docs/release-report.md) |
| Catat penggunaan AI, konteks log yang disamarkan, cara verifikasi | Bagian 9 laporan | [`docs/release-report.md`](docs/release-report.md) |

## Yang berubah dibanding Week 13

| Aspek | Week 13 | Week 14 |
| :--- | :--- | :--- |
| Versi | `1.1.0+2` | `1.2.0+3` |
| Nama package | `week13_ci_cd_automation` | `week14_deployment_monitoring` |
| applicationId | `com.example.week13_ci_cd_automation` | `com.example.week14_deployment_monitoring` |
| Firebase | belum ada | `firebase_core`, `firebase_crashlytics`, `firebase_analytics` |
| Penanganan error | tidak ada | `FlutterError.onError` dan `PlatformDispatcher.onError` |
| Analytics | tidak ada | satu event `beta_feedback_sent` |
| Distribusi | artefak GitHub Actions | Firebase App Distribution |
| Workflow | `flutter-ci.yml` (setiap push) | ditambah `beta-release.yml` (manual) |

## Struktur folder

```
_14_week_14_deployment_monitoring/
├── lib/
│   ├── core/
│   │   ├── app_info.dart                   # versi, dicek silang dengan pubspec
│   │   └── telemetry/
│   │       ├── analytics_events.dart       # nama event dan aturan privasi
│   │       ├── beta_feedback_store.dart    # penyimpanan lokal umpan balik
│   │       ├── crash_handlers.dart         # pemasangan penangkap error
│   │       ├── telemetry.dart              # fasad + sink yang dapat diganti
│   │       └── telemetry_selftest.dart     # flag build verifikasi
│   ├── features/
│   │   ├── diagnostics/presentation/       # layar uji, hanya build verifikasi
│   │   └── notes/presentation/widgets/     # dialog umpan balik beta
│   ├── firebase_options.dart               # hasil flutterfire configure
│   └── main.dart                           # inisialisasi Firebase
├── tool/release/
│   ├── collect.mjs                         # kumpulkan bukti ke results/
│   ├── sanitize.mjs                        # samarkan penanda perangkat pada log
│   ├── compare-apk.mjs                     # bandingkan isi biner dua build
│   ├── distribution.mjs                    # unggah dan baca bukti App Distribution
│   ├── render.mjs                          # render bukti teks menjadi PNG
│   └── screenshots.mjs                     # perkecil tangkapan layar perangkat
├── docs/
│   ├── release-report.md                   # laporan rilis lengkap
│   ├── telemetry.md                        # apa yang dikirim dan tidak
│   └── langkah-berikutnya.md               # pekerjaan yang tersisa
├── screenshots/                            # bukti gambar
└── Laporan-Praktikum-Week-14.md            # laporan praktikum minggu ini
```

## Menjalankan sendiri

```bash
flutter pub get

# Gate yang sama dengan workflow
dart format --output=none --set-exit-if-changed .
flutter analyze --fatal-infos
flutter test

# Kumpulkan bukti rilis
node tool/release/collect.mjs

# Samarkan penanda perangkat pada log bukti
node tool/release/sanitize.mjs

# Ubah bukti menjadi gambar
node tool/release/render.mjs
node tool/release/screenshots.mjs
```

## Dokumentasi pendukung

- [`docs/release-report.md`](docs/release-report.md): laporan rilis beta,
  termasuk keputusan go/no-go dan keterbatasan yang diakui.
- [`docs/telemetry.md`](docs/telemetry.md): daftar data yang dikirim dan yang
  sengaja tidak dikirim, beserta alasannya.
- [`docs/langkah-berikutnya.md`](docs/langkah-berikutnya.md): pekerjaan manual
  dan celah yang perlu ditutup sebelum rilis lebih luas.
- [`Laporan-Praktikum-Week-14.md`](Laporan-Praktikum-Week-14.md): laporan
  praktikum lengkap dengan refleksi dan seluruh screenshot.
