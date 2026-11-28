import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Satu umpan balik yang dikirim penguji dari dalam aplikasi.
///
/// Teks masukan disimpan **di perangkat saja**. Yang dikirim ke Analytics
/// hanyalah kelompok panjangnya, lihat `AnalyticsEvents`.
class BetaFeedback {
  const BetaFeedback({
    required this.comment,
    required this.sentAt,
    required this.appVersion,
  });

  final String comment;
  final DateTime sentAt;
  final String appVersion;

  Map<String, Object> toJson() => {
    'comment': comment,
    'sent_at': sentAt.toIso8601String(),
    'app_version': appVersion,
  };

  static BetaFeedback fromJson(Map<String, Object> json) => BetaFeedback(
    comment: json['comment'] as String? ?? '',
    sentAt:
        DateTime.tryParse(json['sent_at'] as String? ?? '') ?? DateTime.now(),
    appVersion: json['app_version'] as String? ?? '',
  );
}

/// Penyimpanan umpan balik beta di perangkat.
///
/// Alasan tidak mengirim teks umpan balik ke server mana pun pada praktikum
/// ini: belum ada backend yang memiliki kebijakan retensi dan kewenangan
/// akses. Menyimpannya lokal membuat data pribadi tidak keluar dari perangkat
/// penguji, sesuai catatan codelab agar tidak memasukkan data pribadi ke
/// layanan monitoring.
class BetaFeedbackStore {
  BetaFeedbackStore({Future<SharedPreferences> Function()? getPrefs})
    : _getPrefs = getPrefs ?? SharedPreferences.getInstance;

  final Future<SharedPreferences> Function() _getPrefs;

  static const _keyFeedback = 'beta_feedback_entries';

  /// Menambahkan satu umpan balik ke daftar lokal.
  Future<void> save(BetaFeedback feedback) async {
    final prefs = await _getPrefs();
    final existing = prefs.getStringList(_keyFeedback) ?? const <String>[];
    final updated = [...existing, jsonEncode(feedback.toJson())];
    await prefs.setStringList(_keyFeedback, updated);
  }

  /// Membaca seluruh umpan balik yang tersimpan.
  Future<List<BetaFeedback>> readAll() async {
    final prefs = await _getPrefs();
    final raw = prefs.getStringList(_keyFeedback) ?? const <String>[];
    final result = <BetaFeedback>[];
    for (final item in raw) {
      try {
        final decoded = jsonDecode(item);
        if (decoded is Map<String, dynamic>) {
          result.add(BetaFeedback.fromJson(decoded.cast<String, Object>()));
        }
      } catch (_) {
        // Entri rusak dilewati, bukan membuat seluruh daftar gagal dibaca.
      }
    }
    return result;
  }

  /// Menghapus seluruh umpan balik. Dipakai saat penguji ingin membersihkan
  /// data sebelum mengembalikan perangkat.
  Future<void> clear() async {
    final prefs = await _getPrefs();
    await prefs.remove(_keyFeedback);
  }
}
