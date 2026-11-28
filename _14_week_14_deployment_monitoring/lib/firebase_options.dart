// Berkas konfigurasi Firebase untuk aplikasi ini.
//
// Nilai di bawah diambil langsung dari `android/app/google-services.json`
// yang diunduh dari Firebase Console untuk package
// `com.example.week14_deployment_monitoring`. Berkas ini ditulis tangan,
// bukan dihasilkan `flutterfire configure`, karena FlutterFire CLI tidak
// terpasang di mesin pengembang. Isinya identik dengan yang akan dihasilkan
// alat tersebut.
//
// Yang perlu diketahui tentang nilai di dalamnya:
//
// - `apiKey` Firebase untuk Android bukan rahasia. Google mendokumentasikan
//   bahwa key ini membatasi diri lewat package name dan SHA-1 aplikasi
//   pemanggil, sehingga menyimpannya di repository publik dapat diterima.
//   Pembatasan yang lebih kuat tetap perlu lewat App Check, lihat
//   `docs/langkah-berikutnya.md`.
// - `appId` mengikat konfigurasi ini ke satu aplikasi Android di proyek
//   `campus-notify-4a9ca`. Aplikasi Week 6 pada proyek yang sama memakai
//   appId berbeda dan tidak terpengaruh.
//
// Bila suatu saat proyek Firebase diganti, berkas ini dan
// `android/app/google-services.json` harus diperbarui bersamaan. Keduanya
// harus menunjuk ke proyek dan package yang sama, jika tidak build akan gagal
// pada plugin google-services.
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;

/// Opsi Firebase bawaan untuk platform yang sedang berjalan.
///
/// Aplikasi ini hanya menargetkan Android. Platform lain sengaja tidak
/// didaftarkan, dan `currentPlatform` akan melempar pengecualian bila dipanggil
/// pada platform yang belum dikonfigurasi. Itu perilaku yang diinginkan:
/// lebih baik gagal jelas daripada mengirim telemetry ke proyek yang salah.
class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError(
        'Konfigurasi Firebase untuk web belum disiapkan. '
        'Aplikasi ini hanya menargetkan Android.',
      );
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      default:
        throw UnsupportedError(
          'Konfigurasi Firebase untuk platform ini belum disiapkan. '
          'Aplikasi ini hanya menargetkan Android.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyCAmT9ljQcCA8ek6_Ru6WoeeWVnIBtCHsQ',
    appId: '1:1000454076185:android:d3a70dc1027e4d6bbaf788',
    messagingSenderId: '1000454076185',
    projectId: 'campus-notify-4a9ca',
    storageBucket: 'campus-notify-4a9ca.firebasestorage.app',
  );
}
