import 'package:flutter/foundation.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';

import 'telemetry.dart';

/// Memasang penangkap error global dan mengaktifkan pengiriman Crashlytics.
///
/// Dipanggil sekali dari `main()` **setelah** `Firebase.initializeApp()`
/// selesai. Urutan ini penting: memasang handler sebelum Firebase siap akan
/// membuat error pertama hilang tanpa jejak.
///
/// Tiga jalur error yang ditangkap:
///
/// | Jalur | Sumber error | Contoh |
/// | :--- | :--- | :--- |
/// | [FlutterError.onError] | kesalahan di dalam framework Flutter | gagal build widget, overflow layout |
/// | [PlatformDispatcher.onError] | error asinkron di luar framework | `Future` yang gagal tanpa `catchError` |
/// | [FirebaseCrashlytics.recordError] | dipanggil manual | kegagalan yang sudah ditangani tetapi perlu dicatat |
void installCrashHandlers({required bool collectDiagnostics}) {
  // Build beta mengumpulkan laporan; build debug tidak, agar log lokal tidak
  // penuh dan data pengembang tidak terkirim.
  FirebaseCrashlytics.instance.setCrashlyticsCollectionEnabled(
    collectDiagnostics,
  );

  Telemetry.install(const FirebaseTelemetrySink());

  FlutterError.onError = (details) {
    // Tetap cetak ke konsol agar terlihat saat pengembangan.
    FlutterError.presentError(details);

    Telemetry.recordError(
      details.exception,
      details.stack ?? StackTrace.empty,
      fatal: true,
      reason: details.context?.toString(),
    );
  };

  PlatformDispatcher.instance.onError = (error, stack) {
    Telemetry.recordError(error, stack, fatal: true, reason: 'uncaught async');
    // `true` berarti error sudah ditangani, sehingga aplikasi tidak dihentikan.
    return true;
  };

  if (kDebugMode) {
    debugPrint('[telemetry] Crashlytics aktif: $collectDiagnostics');
  }
}
