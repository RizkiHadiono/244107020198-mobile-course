import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';

/// Titik masuk tunggal untuk seluruh telemetry aplikasi.
///
/// Alasan tidak memanggil `FirebaseAnalytics.instance` langsung dari widget:
///
/// 1. Telemetry tidak boleh membuat aplikasi gagal. Bila SDK belum siap atau
///    perangkat tidak punya Play Services, pemanggilan langsung akan melempar
///    exception di tengah alur pengguna.
/// 2. Widget test berjalan tanpa Firebase. Dengan lapisan ini, test dapat
///    memakai [RecordingTelemetrySink] dan memeriksa event tanpa menyentuh
///    jaringan.
///
/// Bawaan sebelum [install] dipanggil adalah [NoopTelemetrySink], sehingga
/// kode yang memanggil telemetry sebelum inisialisasi selesai tidak melakukan
/// apa pun, bukan gagal.
class Telemetry {
  Telemetry._();

  static TelemetrySink _sink = const NoopTelemetrySink();

  /// Sink yang sedang aktif. Dibaca oleh test untuk memeriksa event.
  static TelemetrySink get sink => _sink;

  /// Dipanggil sekali dari `main()` setelah `Firebase.initializeApp()`.
  static void install(TelemetrySink sink) => _sink = sink;

  /// Mengembalikan sink ke keadaan awal. Dipakai test agar tidak bocor antar
  /// kasus uji.
  static void reset() => _sink = const NoopTelemetrySink();

  /// Mencatat satu event Analytics. Kegagalan ditelan dengan sengaja: event
  /// yang hilang lebih baik daripada alur pengguna yang terhenti.
  static Future<void> logEvent(
    String name, {
    Map<String, Object>? parameters,
  }) async {
    try {
      await _sink.logEvent(name, parameters ?? const {});
    } catch (_) {
      // Sengaja diabaikan, lihat dokumentasi kelas.
    }
  }

  /// Mencatat error ke Crashlytics. `fatal` membedakan crash yang menghentikan
  /// aplikasi dari kesalahan yang masih dapat ditangani.
  static Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  }) async {
    try {
      await _sink.recordError(error, stack, fatal: fatal, reason: reason);
    } catch (_) {
      // Sengaja diabaikan, lihat dokumentasi kelas.
    }
  }
}

/// Kontrak pengiriman telemetry, agar implementasi Firebase dapat diganti
/// versi palsu pada test.
abstract class TelemetrySink {
  const TelemetrySink();

  Future<void> logEvent(String name, Map<String, Object> parameters);

  Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  });
}

/// Implementasi yang tidak melakukan apa pun.
class NoopTelemetrySink extends TelemetrySink {
  const NoopTelemetrySink();

  @override
  Future<void> logEvent(String name, Map<String, Object> parameters) async {}

  @override
  Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  }) async {}
}

/// Implementasi yang meneruskan ke Firebase.
class FirebaseTelemetrySink extends TelemetrySink {
  const FirebaseTelemetrySink();

  @override
  Future<void> logEvent(String name, Map<String, Object> parameters) {
    return FirebaseAnalytics.instance.logEvent(
      name: name,
      parameters: parameters,
    );
  }

  @override
  Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  }) {
    return FirebaseCrashlytics.instance.recordError(
      error,
      stack,
      fatal: fatal,
      reason: reason,
    );
  }
}

/// Sink untuk test: menyimpan seluruh panggilan di memori.
///
/// Dipakai di `test/` dan tidak pernah dipasang pada build rilis.
class RecordingTelemetrySink extends TelemetrySink {
  RecordingTelemetrySink();

  final List<RecordedEvent> events = [];
  final List<RecordedError> errors = [];

  @override
  Future<void> logEvent(String name, Map<String, Object> parameters) async {
    events.add(RecordedEvent(name, Map.unmodifiable(parameters)));
  }

  @override
  Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  }) async {
    errors.add(RecordedError(error, fatal, reason));
  }
}

/// Satu event Analytics yang tercatat selama test.
class RecordedEvent {
  const RecordedEvent(this.name, this.parameters);

  final String name;
  final Map<String, Object> parameters;

  @override
  String toString() => 'RecordedEvent($name, $parameters)';
}

/// Satu error yang tercatat selama test.
class RecordedError {
  const RecordedError(this.error, this.fatal, this.reason);

  final Object error;
  final bool fatal;
  final String? reason;

  @override
  String toString() => 'RecordedError($error, fatal: $fatal)';
}
