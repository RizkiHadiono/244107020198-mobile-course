import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'features/ai_chat/presentation/pages/api_key_settings.dart';
import 'features/ai_chat/presentation/pages/chat_screen.dart';
import 'features/announcements/presentation/pages/announcements_page.dart';
import 'features/auth/presentation/pages/login_page.dart';
import 'features/auth/presentation/providers/auth_providers.dart';
import 'features/diagnostics/presentation/diagnostics_page.dart';
import 'features/notes/domain/entities/note.dart';
import 'features/notes/presentation/pages/note_detail_page.dart';
import 'features/notes/presentation/pages/notes_page.dart';
import 'core/telemetry/telemetry_selftest.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authStateProvider);

  return GoRouter(
    initialLocation: '/notes',
    redirect: (BuildContext context, GoRouterState state) {
      if (authState.isLoading) return null;

      final isLoggingIn = state.matchedLocation == '/login';
      final isLoggedIn = authState.isAuthenticated;

      if (!isLoggedIn && !isLoggingIn) {
        return '/login';
      }
      if (isLoggedIn && isLoggingIn) {
        return '/notes';
      }
      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (context, state) => const LoginPage()),
      GoRoute(
        path: '/notes',
        builder: (context, state) => const NotesPage(),
        routes: [
          GoRoute(
            path: ':id',
            builder: (context, state) {
              final noteExtra = state.extra as Note?;
              if (noteExtra != null) {
                return NoteDetailPage(note: noteExtra);
              }
              final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
              return NoteDetailPage(
                note: Note(
                  id: id,
                  title: 'Catatan #$id',
                  body: '',
                  updatedAt: DateTime.now(),
                ),
              );
            },
          ),
        ],
      ),
      GoRoute(
        path: '/announcements',
        builder: (context, state) => const AnnouncementsPage(),
      ),
      GoRoute(
        path: '/chat',
        builder: (context, state) => const ChatScreen(),
        routes: [
          GoRoute(
            path: 'settings',
            builder: (context, state) => const ApiKeySettingsPage(),
          ),
        ],
      ),
      // Layar diagnostik hanya terdaftar pada build verifikasi. Build beta
      // normal dibangun tanpa flag ini, sehingga rute tidak ada sama sekali,
      // bukan sekadar disembunyikan tombolnya.
      if (kTelemetrySelfTest)
        GoRoute(
          path: '/diagnostics',
          builder: (context, state) => const DiagnosticsPage(),
        ),
    ],
  );
});
