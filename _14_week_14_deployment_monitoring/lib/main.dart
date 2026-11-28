import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/telemetry/crash_handlers.dart';
import 'firebase_options.dart';
import 'routes.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  _configureImageCache();

  // Week 14: Firebase harus siap sebelum handler error dipasang. Bila
  // inisialisasi gagal, aplikasi tetap dijalankan tanpa telemetry, bukan
  // menampilkan layar kosong kepada penguji.
  await _initializeTelemetry();

  runApp(const ProviderScope(child: CleanArchitectureApp()));
}

/// Menyiapkan Firebase dan penangkap error.
///
/// Kegagalan di sini sengaja tidak diteruskan ke pemanggil. Alasan: pada
/// perangkat tanpa Play Services, `Firebase.initializeApp` dapat gagal, dan
/// aplikasi catatan tetap harus dapat dipakai. Ketiadaan telemetry dicatat di
/// log, bukan dijadikan alasan untuk berhenti.
Future<void> _initializeTelemetry() async {
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    installCrashHandlers(collectDiagnostics: !kDebugMode);
  } catch (error, stack) {
    debugPrint('[telemetry] Firebase gagal disiapkan: $error');
    debugPrintStack(stackTrace: stack);
  }
}

/// Week 11: batasi cache gambar agar memori tidak membengkak saat pengguna
/// menggulir daftar bergambar panjang.
///
/// Default Flutter: 1000 gambar / 100 MB. Untuk aplikasi ini 200 gambar /
/// 60 MB sudah lebih dari cukup dan menurunkan risiko OOM di perangkat
/// berspesifikasi rendah.
void _configureImageCache() {
  final cache = PaintingBinding.instance.imageCache;
  cache.maximumSize = 200;
  cache.maximumSizeBytes = 60 << 20; // 60 MB
}

class CleanArchitectureApp extends ConsumerWidget {
  const CleanArchitectureApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);

    return MaterialApp.router(
      title: 'Clean Notes',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB),
          brightness: Brightness.light,
        ),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB),
          brightness: Brightness.dark,
        ),
      ),
      routerConfig: router,
    );
  }
}
