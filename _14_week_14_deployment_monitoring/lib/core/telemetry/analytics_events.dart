/// Daftar nama event Analytics yang dipakai aplikasi ini.
///
/// Aturannya satu: **isi yang diketik pengguna tidak pernah dikirim**. Yang
/// dikirim hanya nama aksi dan nilai kategoris yang sudah dibulatkan, karena
/// itu yang dibutuhkan untuk mengevaluasi rilis beta.
///
/// Setiap event wajib punya keterangan di sini, supaya nama dan parameter
/// tidak berubah diam-diam dan laporan rilis tetap dapat dicocokkan dengan
/// data di dashboard.
abstract final class AnalyticsEvents {
  /// Dikirim saat penguji menekan "Kirim" pada dialog Beta feedback.
  ///
  /// Parameter:
  /// - `screen_name` (String): layar asal umpan balik, sekarang selalu
  ///   `notes`. Nilainya konstanta, bukan nama berkas atau judul catatan.
  /// - `comment_length_bucket` (String): `empty`, `short`, `medium`, atau
  ///   `long`. Hanya kelompok panjang, bukan teksnya.
  /// - `has_note_selected` (bool): apakah penguji membuka detail catatan
  ///   sebelum memberi umpan balik. Membantu menilai alur mana yang dicoba.
  static const String betaFeedbackSent = 'beta_feedback_sent';

  /// Dikirim saat penguji memicu error uji dari menu diagnostik.
  ///
  /// Event ini sengaja terpisah dari Crashlytics. Crashlytics membuktikan
  /// error sampai ke dashboard, sedangkan event ini membuktikan kanal
  /// Analytics hidup pada build yang sama.
  static const String telemetrySelfTestTriggered = 'telemetry_selftest';

  /// Seluruh nama event yang sah. Dipakai test agar tidak ada nama yang salah
  /// ketik masuk ke produksi.
  static const Set<String> all = {betaFeedbackSent, telemetrySelfTestTriggered};

  /// Nama parameter yang boleh dikirim bersama [betaFeedbackSent].
  static const Set<String> betaFeedbackParameters = {
    'screen_name',
    'comment_length_bucket',
    'has_note_selected',
  };
}

/// Mengubah panjang teks menjadi kelompok, bukan angka mentah.
///
/// Angka mentah pun sebenarnya tidak sensitif, tetapi kelompok lebih tahan
/// terhadap perubahan kecil dan lebih mudah dibaca di dashboard. Batasnya
/// dipilih agar "komentar satu kalimat" dan "komentar panjang" terpisah.
String commentLengthBucket(int length) {
  if (length <= 0) return 'empty';
  if (length < 40) return 'short';
  if (length < 160) return 'medium';
  return 'long';
}
