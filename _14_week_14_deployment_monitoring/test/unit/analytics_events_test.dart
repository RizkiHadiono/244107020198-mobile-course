import 'package:flutter_test/flutter_test.dart';
import 'package:week14_deployment_monitoring/core/telemetry/analytics_events.dart';

void main() {
  group('commentLengthBucket', () {
    test('komentar kosong masuk kelompok empty', () {
      expect(commentLengthBucket(0), 'empty');
    });

    test('panjang negatif juga dianggap empty', () {
      expect(commentLengthBucket(-5), 'empty');
    });

    test('batas bawah short adalah 1 karakter', () {
      expect(commentLengthBucket(1), 'short');
    });

    test('batas atas short adalah 39 karakter', () {
      expect(commentLengthBucket(39), 'short');
    });

    test('batas bawah medium adalah 40 karakter', () {
      expect(commentLengthBucket(40), 'medium');
    });

    test('batas atas medium adalah 159 karakter', () {
      expect(commentLengthBucket(159), 'medium');
    });

    test('batas bawah long adalah 160 karakter', () {
      expect(commentLengthBucket(160), 'long');
    });

    test('komentar sangat panjang tetap long', () {
      expect(commentLengthBucket(5000), 'long');
    });

    test('seluruh hasil selalu salah satu dari empat kelompok', () {
      const allowed = {'empty', 'short', 'medium', 'long'};
      for (final length in [0, 1, 20, 39, 40, 100, 159, 160, 999]) {
        expect(allowed, contains(commentLengthBucket(length)));
      }
    });
  });

  group('AnalyticsEvents', () {
    test('nama event beta feedback sesuai codelab', () {
      expect(AnalyticsEvents.betaFeedbackSent, 'beta_feedback_sent');
    });

    test('nama event self test tercatat di daftar all', () {
      expect(
        AnalyticsEvents.all,
        contains(AnalyticsEvents.telemetrySelfTestTriggered),
      );
    });

    test('daftar all tidak memuat nama kosong', () {
      for (final name in AnalyticsEvents.all) {
        expect(name.trim(), isNotEmpty);
      }
    });

    test('nama event hanya memakai huruf kecil, angka, dan garis bawah', () {
      final pattern = RegExp(r'^[a-z][a-z0-9_]*$');
      for (final name in AnalyticsEvents.all) {
        expect(
          pattern.hasMatch(name),
          isTrue,
          reason: 'Nama event "$name" tidak sesuai aturan Firebase Analytics',
        );
      }
    });

    test('parameter beta feedback sesuai yang dikirim dialog', () {
      expect(AnalyticsEvents.betaFeedbackParameters, {
        'screen_name',
        'comment_length_bucket',
        'has_note_selected',
      });
    });

    test('tidak ada parameter yang menyerupai data pribadi', () {
      // Nama yang dilarang diperiksa sebagai nama utuh, bukan potongan kata.
      // Alasannya: `comment_length_bucket` memang memuat kata "comment",
      // tetapi nilainya hanya kelompok panjang, bukan isi komentar. Yang
      // berbahaya adalah parameter yang benar-benar membawa isi.
      const forbidden = {
        'email',
        'token',
        'password',
        'comment',
        'text',
        'content',
        'note_title',
        'note_body',
        'user_id',
        'message',
      };
      for (final parameter in AnalyticsEvents.betaFeedbackParameters) {
        expect(
          forbidden,
          isNot(contains(parameter)),
          reason: 'Parameter "$parameter" membawa data pribadi',
        );
        expect(
          parameter.endsWith('_text') || parameter.endsWith('_content'),
          isFalse,
          reason: 'Parameter "$parameter" tampak membawa isi ketikan pengguna',
        );
      }
    });

    test('parameter yang membawa panjang memakai akhiran yang jelas', () {
      // Penanda bahwa nilainya kategoris: `_bucket` atau `_count`.
      const allowed = {
        'comment_length_bucket',
        'screen_name',
        'has_note_selected',
      };
      expect(AnalyticsEvents.betaFeedbackParameters, allowed);
      expect(
        AnalyticsEvents.betaFeedbackParameters
            .where((p) => p.contains('length'))
            .every((p) => p.endsWith('_bucket')),
        isTrue,
      );
    });
  });
}
