/// Penanda build yang dipakai untuk memverifikasi telemetry.
///
/// Nilainya berasal dari `--dart-define`, bukan dari variabel biasa, sehingga
/// dapat berbeda antara build beta normal dan build verifikasi tanpa mengubah
/// satu baris kode pun.
///
/// Build beta normal:
/// ```bash
/// flutter build apk --release
/// ```
/// Tombol diagnostik tidak muncul, sehingga tidak ada tombol uji yang ikut ke
/// tangan penguji.
///
/// Build verifikasi:
/// ```bash
/// flutter build apk --release --dart-define=TELEMETRY_SELFTEST=true
/// ```
/// Tombol diagnostik muncul, dipakai untuk membuktikan Crashlytics dan
/// Analytics menerima data, lalu build ini dibuang.
const bool kTelemetrySelfTest = bool.fromEnvironment('TELEMETRY_SELFTEST');

/// Nama build untuk label di layar diagnostik.
const String kTelemetryBuildLabel = String.fromEnvironment(
  'TELEMETRY_BUILD_LABEL',
  defaultValue: 'beta',
);
