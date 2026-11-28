/// Identitas versi aplikasi yang ditampilkan di layar dan dicatat pada umpan
/// balik beta.
///
/// Nilai ini **harus** sama dengan `version` di `pubspec.yaml`. Menjaganya
/// tetap sinkron secara manual rawan salah, karena itu
/// `tool/release/collect.mjs` membandingkan keduanya dan berhenti bila
/// berbeda. Pemeriksaan itu ikut tercatat di `tool/release/results/`, sehingga
/// laporan rilis dapat membuktikan versinya cocok.
const String kAppVersion = '1.2.0+3';

/// Nama versi tanpa build number, untuk ditampilkan ke penguji.
const String kAppVersionName = '1.2.0';

/// Build number saja.
const String kAppBuildNumber = '3';
