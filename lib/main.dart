import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'ui/main_layout.dart';
import 'core/services/notification_service.dart'; // Import service
import 'core/providers.dart'; // Import providers
import 'package:timezone/data/latest.dart' as tz; // Import tz data

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Notifications
  tz.initializeTimeZones();
  final notificationService = NotificationService();
  await notificationService.init();

  runApp(
    ProviderScope(
      overrides: [
        notificationServiceProvider.overrideWithValue(notificationService),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LOAH',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB), // Vibrant Blue (Tailwind Blue 600)
          brightness: Brightness.light,
        ),
        useMaterial3: true,
        textTheme: GoogleFonts.interTextTheme(),
      ),
      home: const MainLayout(),
    );
  }
}
