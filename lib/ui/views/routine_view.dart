import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/models/models.dart';
import '../../core/providers.dart';
import '../widgets/routine_card.dart';
import 'routine_player_view.dart';

class RoutineView extends ConsumerWidget {
  const RoutineView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final routines = ref.watch(routinesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text("Routines")),
      body: routines.isEmpty
          ? const Center(child: Text("No routines found. Create one!"))
          : ListView.builder(
              itemCount: routines.length,
              itemBuilder: (context, index) {
                final routine = routines[index];
                return RoutineCard(
                  routine: routine,
                  onTap: () {
                    ref.read(routinePlayerProvider.notifier).startRoutine(routine);
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const RoutinePlayerView()),
                    );
                  },
                );
              },
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
           // Show add dialog
           _showAddRoutineDialog(context, ref);
        },
        child: const Icon(Icons.add),
      ),
    );
  }

  void _showAddRoutineDialog(BuildContext context, WidgetRef ref) {
      // Simplified creation for now
      showDialog(
        context: context,
        builder: (context) => AlertDialog(
            title: const Text("Not Implemented"),
            content: const Text("Routine creator is complex. Coming soon!"),
            actions: [
                TextButton(onPressed: () => Navigator.pop(context), child: const Text("OK"))
            ],
        ),
      );
  }
}
