import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:week14_deployment_monitoring/core/telemetry/analytics_events.dart';
import 'package:week14_deployment_monitoring/core/telemetry/beta_feedback_store.dart';
import 'package:week14_deployment_monitoring/core/telemetry/telemetry.dart';
import 'package:week14_deployment_monitoring/features/notes/presentation/widgets/beta_feedback_dialog.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late RecordingTelemetrySink sink;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    sink = RecordingTelemetrySink();
    Telemetry.install(sink);
  });

  tearDown(Telemetry.reset);

  Future<void> pumpDialog(WidgetTester tester, {bool hasNoteSelected = false}) {
    return tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => Center(
              child: ElevatedButton(
                onPressed: () => showDialog<void>(
                  context: context,
                  builder: (_) =>
                      BetaFeedbackDialog(hasNoteSelected: hasNoteSelected),
                ),
                child: const Text('buka'),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<void> openDialog(WidgetTester tester) async {
    await tester.tap(find.text('buka'));
    await tester.pumpAndSettle();
  }

  group('BetaFeedbackDialog', () {
    testWidgets('menampilkan versi build pada keterangan', (tester) async {
      await pumpDialog(tester);
      await openDialog(tester);

      expect(find.textContaining('Build 1.2.0+3'), findsOneWidget);
    });

    testWidgets('mengirim satu event beta_feedback_sent', (tester) async {
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.enterText(
        find.byKey(const Key('betaFeedbackField')),
        'Tombol simpan sulit dijangkau',
      );
      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      expect(sink.events, hasLength(1));
      expect(sink.events.single.name, AnalyticsEvents.betaFeedbackSent);
    });

    testWidgets('parameter event tidak memuat teks komentar', (tester) async {
      const comment = 'Rahasia: email saya budi@example.com';
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.enterText(
        find.byKey(const Key('betaFeedbackField')),
        comment,
      );
      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      final parameters = sink.events.single.parameters;

      // Tidak ada nilai parameter yang berisi teks asli.
      for (final value in parameters.values) {
        expect(value.toString(), isNot(contains('budi@example.com')));
        expect(value.toString(), isNot(contains('Rahasia')));
      }
      expect(parameters.keys.toSet(), AnalyticsEvents.betaFeedbackParameters);
    });

    testWidgets('mengirim kelompok panjang, bukan panjang mentah', (
      tester,
    ) async {
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.enterText(
        find.byKey(const Key('betaFeedbackField')),
        'pendek',
      );
      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      expect(
        sink.events.single.parameters['comment_length_bucket'],
        commentLengthBucket('pendek'.length),
      );
    });

    testWidgets('komentar kosong tetap tercatat sebagai empty', (tester) async {
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      expect(sink.events.single.parameters['comment_length_bucket'], 'empty');
    });

    testWidgets('menyimpan teks ke perangkat, bukan ke Analytics', (
      tester,
    ) async {
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.enterText(
        find.byKey(const Key('betaFeedbackField')),
        'Catatan tersimpan lokal',
      );
      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      final stored = await BetaFeedbackStore().readAll();
      expect(stored, hasLength(1));
      expect(stored.single.comment, 'Catatan tersimpan lokal');
    });

    testWidgets('meneruskan has_note_selected sesuai konteks', (tester) async {
      await pumpDialog(tester, hasNoteSelected: true);
      await openDialog(tester);

      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      expect(sink.events.single.parameters['has_note_selected'], isTrue);
    });

    testWidgets('batal tidak mengirim event dan tidak menyimpan', (
      tester,
    ) async {
      await pumpDialog(tester);
      await openDialog(tester);

      await tester.enterText(
        find.byKey(const Key('betaFeedbackField')),
        'tidak jadi dikirim',
      );
      await tester.tap(find.byKey(const Key('betaFeedbackCancel')));
      await tester.pumpAndSettle();

      expect(sink.events, isEmpty);
      expect(await BetaFeedbackStore().readAll(), isEmpty);
    });

    testWidgets('dialog tertutup setelah berhasil dikirim', (tester) async {
      await pumpDialog(tester);
      await openDialog(tester);

      expect(find.byKey(const Key('betaFeedbackField')), findsOneWidget);

      await tester.tap(find.byKey(const Key('betaFeedbackSend')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('betaFeedbackField')), findsNothing);
    });

    testWidgets('menampilkan penjelasan bahwa teks tidak dikirim', (
      tester,
    ) async {
      await pumpDialog(tester);
      await openDialog(tester);

      expect(
        find.textContaining('disimpan di perangkat ini saja'),
        findsOneWidget,
      );
    });
  });
}
