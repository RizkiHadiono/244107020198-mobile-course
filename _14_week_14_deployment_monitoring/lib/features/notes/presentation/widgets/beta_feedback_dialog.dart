import 'package:flutter/material.dart';

import '../../../../core/app_info.dart';
import '../../../../core/telemetry/analytics_events.dart';
import '../../../../core/telemetry/beta_feedback_store.dart';
import '../../../../core/telemetry/telemetry.dart';

/// Dialog umpan balik beta.
///
/// Isi yang diketik penguji **tidak** dikirim ke Analytics. Yang terjadi saat
/// tombol Kirim ditekan:
///
/// 1. Teks disimpan di perangkat lewat [BetaFeedbackStore].
/// 2. Satu event `beta_feedback_sent` dikirim, berisi nama layar, kelompok
///    panjang komentar, dan apakah penguji membuka detail catatan.
///
/// Pemisahan ini disengaja agar event tetap berguna untuk mengevaluasi rilis
/// tanpa memindahkan tulisan bebas penguji ke layanan pihak ketiga.
class BetaFeedbackDialog extends StatefulWidget {
  const BetaFeedbackDialog({
    super.key,
    this.hasNoteSelected = false,
    this.store,
  });

  /// Apakah penguji membuka detail catatan sebelum memberi umpan balik.
  final bool hasNoteSelected;

  /// Dapat diganti pada test agar tidak menyentuh SharedPreferences asli.
  final BetaFeedbackStore? store;

  @override
  State<BetaFeedbackDialog> createState() => _BetaFeedbackDialogState();
}

class _BetaFeedbackDialogState extends State<BetaFeedbackDialog> {
  final TextEditingController _controller = TextEditingController();
  bool _isSaving = false;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final comment = _controller.text.trim();
    setState(() {
      _isSaving = true;
      _error = null;
    });

    final store = widget.store ?? BetaFeedbackStore();
    try {
      await store.save(
        BetaFeedback(
          comment: comment,
          sentAt: DateTime.now(),
          appVersion: kAppVersion,
        ),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isSaving = false;
        _error = 'Umpan balik gagal disimpan di perangkat. Coba lagi.';
      });
      return;
    }

    // Teks tidak ikut. Hanya kelompok panjang dan konteks layar.
    await Telemetry.logEvent(
      AnalyticsEvents.betaFeedbackSent,
      parameters: {
        'screen_name': 'notes',
        'comment_length_bucket': commentLengthBucket(comment.length),
        'has_note_selected': widget.hasNoteSelected,
      },
    );

    if (!mounted) return;
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      title: const Text(
        'Umpan Balik Beta',
        style: TextStyle(fontWeight: FontWeight.bold),
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Build $kAppVersion. Ceritakan bagian yang membingungkan atau '
              'bermasalah saat Anda mencoba aplikasi ini.',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              key: const Key('betaFeedbackField'),
              controller: _controller,
              autofocus: true,
              maxLines: 4,
              maxLength: 500,
              enabled: !_isSaving,
              decoration: InputDecoration(
                labelText: 'Catatan untuk pengembang',
                hintText: 'Mis. pencarian tidak menemukan catatan lama',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
            if (_error != null)
              Text(
                _error!,
                style: TextStyle(color: theme.colorScheme.error, fontSize: 12),
              ),
            const SizedBox(height: 4),
            Row(
              children: [
                Icon(
                  Icons.lock_outline_rounded,
                  size: 14,
                  color: theme.colorScheme.outline,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Teks disimpan di perangkat ini saja. Yang dikirim ke '
                    'Analytics hanya panjang komentar, bukan isinya.',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: theme.colorScheme.outline,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          key: const Key('betaFeedbackCancel'),
          onPressed: _isSaving ? null : () => Navigator.of(context).pop(false),
          child: const Text('Batal'),
        ),
        FilledButton(
          key: const Key('betaFeedbackSend'),
          onPressed: _isSaving ? null : _submit,
          child: _isSaving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Kirim'),
        ),
      ],
    );
  }
}

/// Membuka [BetaFeedbackDialog] dan menampilkan konfirmasi bila terkirim.
Future<void> showBetaFeedbackDialog(
  BuildContext context, {
  bool hasNoteSelected = false,
}) async {
  final messenger = ScaffoldMessenger.of(context);
  final sent = await showDialog<bool>(
    context: context,
    builder: (_) => BetaFeedbackDialog(hasNoteSelected: hasNoteSelected),
  );

  if (sent != true) return;
  messenger.showSnackBar(
    const SnackBar(content: Text('Terima kasih, umpan balik tersimpan.')),
  );
}
