import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../core/models/models.dart';
import '../../core/providers.dart';
import '../widgets/habit_card.dart';

class HabitView extends ConsumerWidget {
  const HabitView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final habits = ref.watch(habitsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text("Habits")),
      body: habits.isEmpty
          ? const Center(child: Text("No habits yet. Start one!"))
          : ListView.builder(
              itemCount: habits.length,
              itemBuilder: (context, index) {
                return HabitCard(habit: habits[index]);
              },
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddHabitDialog(context, ref),
        child: const Icon(Icons.add),
      ),
    );
  }

  void _showAddHabitDialog(BuildContext context, WidgetRef ref) {
    final titleController = TextEditingController();
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("New Habit"),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: titleController,
              decoration: const InputDecoration(labelText: "Habit Title"),
              autofocus: true,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text("Cancel")),
          ElevatedButton(
            onPressed: () {
              if (titleController.text.isNotEmpty) {
                final newHabit = Habit(
                  id: const Uuid().v4(),
                  title: titleController.text,
                  color: "bg-indigo-500", // Default string color from React
                  type: HabitType.simple,
                  frequency: HabitFrequency(type: HabitFrequencyType.daily),
                  goal: HabitGoal(type: HabitGoalType.check, target: 1, unit: 'times'),
                  history: {},
                  streak: 0,
                  createdAt: DateTime.now().millisecondsSinceEpoch,
                );
                ref.read(habitsProvider.notifier).addHabit(newHabit);
                Navigator.pop(context);
              }
            },
            child: const Text("Add"),
          ),
        ],
      ),
    );
  }
}
