import 'package:flutter_test/flutter_test.dart';
import 'package:week14_deployment_monitoring/core/telemetry/telemetry.dart';

/// Sink yang selalu gagal, untuk membuktikan telemetry tidak menjatuhkan
/// aplikasi ketika layanan monitoring bermasalah.
class _ThrowingSink extends TelemetrySink {
  const _ThrowingSink();

  @override
  Future<void> logEvent(String name, Map<String, Object> parameters) {
    throw StateError('jaringan mati');
  }

  @override
  Future<void> recordError(
    Object error,
    StackTrace stack, {
    required bool fatal,
    String? reason,
  }) {
    throw StateError('jaringan mati');
  }
}

void main() {
  tearDown(Telemetry.reset);

  group('Telemetry', () {
    test('bawaan tidak melakukan apa pun sebelum install', () async {
      expect(Telemetry.sink, isA<NoopTelemetrySink>());

      // Tidak melempar walaupun belum ada Firebase.
      await Telemetry.logEvent('apa_saja');
      await Telemetry.recordError(
        StateError('uji'),
        StackTrace.current,
        fatal: true,
      );
    });

    test('meneruskan event ke sink yang terpasang', () async {
      final sink = RecordingTelemetrySink();
      Telemetry.install(sink);

      await Telemetry.logEvent('beta_feedback_sent', parameters: {'a': 1});

      expect(sink.events, hasLength(1));
      expect(sink.events.single.name, 'beta_feedback_sent');
      expect(sink.events.single.parameters, {'a': 1});
    });

    test('parameter bawaan adalah peta kosong, bukan null', () async {
      final sink = RecordingTelemetrySink();
      Telemetry.install(sink);

      await Telemetry.logEvent('tanpa_parameter');

      expect(sink.events.single.parameters, isEmpty);
    });

    test('meneruskan error beserta penanda fatal', () async {
      final sink = RecordingTelemetrySink();
      Telemetry.install(sink);

      await Telemetry.recordError(
        StateError('gagal'),
        StackTrace.current,
        fatal: false,
        reason: 'telemetry_selftest',
      );

      expect(sink.errors, hasLength(1));
      expect(sink.errors.single.fatal, isFalse);
      expect(sink.errors.single.reason, 'telemetry_selftest');
    });

    test('sink yang melempar tidak menjatuhkan pemanggil', () async {
      Telemetry.install(const _ThrowingSink());

      // Kedua panggilan harus selesai tanpa exception.
      await Telemetry.logEvent('beta_feedback_sent');
      await Telemetry.recordError(
        StateError('uji'),
        StackTrace.current,
        fatal: true,
      );
    });

    test('reset mengembalikan ke sink no-op', () async {
      final sink = RecordingTelemetrySink();
      Telemetry.install(sink);
      Telemetry.reset();

      await Telemetry.logEvent('setelah_reset');

      expect(sink.events, isEmpty);
      expect(Telemetry.sink, isA<NoopTelemetrySink>());
    });

    test('beberapa event tercatat berurutan', () async {
      final sink = RecordingTelemetrySink();
      Telemetry.install(sink);

      await Telemetry.logEvent('pertama');
      await Telemetry.logEvent('kedua');

      expect(sink.events.map((e) => e.name), ['pertama', 'kedua']);
    });
  });
}
