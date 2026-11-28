import 'package:flutter/material.dart';

import '../../../../core/app_info.dart';
import '../../../../core/telemetry/analytics_events.dart';
import '../../../../core/telemetry/telemetry.dart';
import '../../../../core/telemetry/telemetry_selftest.dart';

/// Layar diagnostik untuk membuktikan telemetry sampai ke dashboard.
///
/// Layar ini **hanya** ada pada build yang dibangun dengan
/// `--dart-define=TELEMETRY_SELFTEST=true`. Build beta normal tidak memuatnya,
/// sehingga penguji tidak pernah melihat tombol "buat crash".
///
/// Alasan tidak memakai `FirebaseCrashlytics.instance.crash()` untuk uji:
/// crash yang menghentikan proses membuat aplikasi harus dibuka ulang, dan
/// pada emulator hal itu menyulitkan pencatatan bukti berurutan. Error
/// non-fatal sudah cukup membuktikan jalur pengiriman bekerja, dan cara itu
/// juga yang disarankan dokumentasi Crashlytics untuk pengujian.
class DiagnosticsPage extends StatefulWidget {
  const DiagnosticsPage({super.key});

  @override
  State<DiagnosticsPage> createState() => _DiagnosticsPageState();
}

class _DiagnosticsPageState extends State<DiagnosticsPage> {
  String _lastAction = 'Belum ada aksi';

  Future<void> _sendAnalyticsEvent() async {
    await Telemetry.logEvent(
      AnalyticsEvents.telemetrySelfTestTriggered,
      parameters: {
        'screen_name': 'diagnostics',
        'build_label': kTelemetryBuildLabel,
      },
    );
    if (!mounted) return;
    setState(() {
      _lastAction =
          'Event ${AnalyticsEvents.telemetrySelfTestTriggered} dikirim pada '
          '${TimeOfDay.now().format(context)}';
    });
  }

  Future<void> _sendNonFatalError() async {
    try {
      throw StateError('Kesalahan uji telemetry dari layar diagnostik');
    } catch (error, stack) {
      await Telemetry.recordError(
        error,
        stack,
        fatal: false,
        reason: 'telemetry_selftest',
      );
    }
    if (!mounted) return;
    setState(() {
      _lastAction =
          'Error non-fatal dikirim ke Crashlytics pada '
          '${TimeOfDay.now().format(context)}';
    });
  }

  Future<void> _sendUncaughtError() async {
    // Error ini sengaja tidak ditangkap. `PlatformDispatcher.onError` yang
    // dipasang di `main()` akan meneruskannya ke Crashlytics sebagai fatal.
    Future<void>.error(StateError('Error asinkron uji telemetry'));
    if (!mounted) return;
    setState(() {
      _lastAction = 'Error asinkron dipicu, lihat logcat untuk jejaknya';
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Diagnostik Telemetry')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              side: BorderSide(color: theme.colorScheme.outlineVariant),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Build verifikasi',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  _InfoRow(label: 'Versi', value: kAppVersion),
                  _InfoRow(label: 'Label build', value: kTelemetryBuildLabel),
                  _InfoRow(
                    label: 'Self test',
                    value: kTelemetrySelfTest ? 'aktif' : 'nonaktif',
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Aksi uji',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          FilledButton.tonalIcon(
            key: const Key('selftestAnalytics'),
            onPressed: _sendAnalyticsEvent,
            icon: const Icon(Icons.analytics_outlined),
            label: const Text('Kirim event Analytics'),
          ),
          const SizedBox(height: 8),
          FilledButton.tonalIcon(
            key: const Key('selftestNonFatal'),
            onPressed: _sendNonFatalError,
            icon: const Icon(Icons.report_outlined),
            label: const Text('Kirim error non-fatal'),
          ),
          const SizedBox(height: 8),
          FilledButton.tonalIcon(
            key: const Key('selftestAsyncError'),
            onPressed: _sendUncaughtError,
            icon: const Icon(Icons.bolt_outlined),
            label: const Text('Picu error asinkron (fatal)'),
          ),
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: theme.colorScheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Aksi terakhir',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: theme.colorScheme.outline,
                  ),
                ),
                const SizedBox(height: 4),
                Text(_lastAction, key: const Key('selftestLastAction')),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Text(
            'Layar ini tidak ada pada build yang diserahkan ke penguji. '
            'Build beta normal dibangun tanpa flag TELEMETRY_SELFTEST.',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.outline,
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          Text(value, style: theme.textTheme.bodySmall),
        ],
      ),
    );
  }
}
