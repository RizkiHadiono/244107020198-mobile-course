import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:week14_deployment_monitoring/core/telemetry/beta_feedback_store.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('BetaFeedbackStore', () {
    test('daftar kosong pada penyimpanan baru', () async {
      final store = BetaFeedbackStore();
      expect(await store.readAll(), isEmpty);
    });

    test('menyimpan satu umpan balik dan membacanya kembali', () async {
      final store = BetaFeedbackStore();
      final sentAt = DateTime(2026, 11, 28, 10, 30);

      await store.save(
        BetaFeedback(
          comment: 'Pencarian terasa lambat',
          sentAt: sentAt,
          appVersion: '1.2.0+3',
        ),
      );

      final entries = await store.readAll();
      expect(entries, hasLength(1));
      expect(entries.single.comment, 'Pencarian terasa lambat');
      expect(entries.single.appVersion, '1.2.0+3');
      expect(entries.single.sentAt, sentAt);
    });

    test('beberapa umpan balik tersimpan berurutan', () async {
      final store = BetaFeedbackStore();
      for (var i = 0; i < 3; i++) {
        await store.save(
          BetaFeedback(
            comment: 'Umpan balik $i',
            sentAt: DateTime(2026, 11, 28, 10, i),
            appVersion: '1.2.0+3',
          ),
        );
      }

      final entries = await store.readAll();
      expect(entries.map((e) => e.comment), [
        'Umpan balik 0',
        'Umpan balik 1',
        'Umpan balik 2',
      ]);
    });

    test('clear menghapus seluruh umpan balik', () async {
      final store = BetaFeedbackStore();
      await store.save(
        BetaFeedback(
          comment: 'akan dihapus',
          sentAt: DateTime(2026, 11, 28),
          appVersion: '1.2.0+3',
        ),
      );

      await store.clear();
      expect(await store.readAll(), isEmpty);
    });

    test('entri rusak dilewati tanpa menggagalkan pembacaan', () async {
      SharedPreferences.setMockInitialValues({
        'beta_feedback_entries': [
          'bukan json',
          '{"comment":"valid","sent_at":"2026-11-28T10:00:00.000","app_version":"1.2.0+3"}',
        ],
      });

      final store = BetaFeedbackStore();
      final entries = await store.readAll();

      expect(entries, hasLength(1));
      expect(entries.single.comment, 'valid');
    });

    test('komentar kosong tetap dapat disimpan', () async {
      final store = BetaFeedbackStore();
      await store.save(
        BetaFeedback(
          comment: '',
          sentAt: DateTime(2026, 11, 28),
          appVersion: '1.2.0+3',
        ),
      );

      final entries = await store.readAll();
      expect(entries.single.comment, isEmpty);
    });
  });

  group('BetaFeedback serialisasi', () {
    test('toJson lalu fromJson mengembalikan nilai yang sama', () {
      final original = BetaFeedback(
        comment: 'Teks uji',
        sentAt: DateTime(2026, 11, 28, 9, 15),
        appVersion: '1.2.0+3',
      );

      final restored = BetaFeedback.fromJson(original.toJson());

      expect(restored.comment, original.comment);
      expect(restored.sentAt, original.sentAt);
      expect(restored.appVersion, original.appVersion);
    });
  });
}
