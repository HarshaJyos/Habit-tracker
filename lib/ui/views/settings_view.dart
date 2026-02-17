import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class SettingsView extends ConsumerWidget {
  const SettingsView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text("Settings")),
      body: ListView(
        children: [
          const ListTile(
            leading: Icon(Icons.person),
            title: Text("Profile"),
            subtitle: Text("Manage your account"),
            trailing: Icon(Icons.arrow_forward_ios, size: 16),
          ),
          const Divider(),
          const ListTile(
            leading: Icon(Icons.backup),
            title: Text("Data & Backup"),
            subtitle: Text("Export or import your data"),
            trailing: Icon(Icons.arrow_forward_ios, size: 16),
          ),
          const Divider(),
          const ListTile(
            leading: Icon(Icons.palette),
            title: Text("Appearance"),
            subtitle: Text("Dark mode, themes, etc."),
            trailing: Icon(Icons.arrow_forward_ios, size: 16),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.info),
            title: const Text("About"),
            subtitle: const Text("Habit Tracker v1.0.0"),
            onTap: () {
               showAboutDialog(
                context: context,
                applicationName: "Habit Tracker",
                applicationVersion: "1.0.0",
                children: [
                    const Text("A minimal, powerful habit tracker built with Flutter."),
                ]
               );
            },
          ),
        ],
      ),
    );
  }
}
