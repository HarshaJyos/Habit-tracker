import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/models/models.dart';
import '../../core/providers.dart';

class HabitCard extends ConsumerWidget {
  final Habit habit;

  const HabitCard({super.key, required this.habit});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final now = DateTime.now();
    final todayKey = "${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}";
    final isCompletedToday = (habit.history[todayKey] ?? 0) >= habit.goal.target;

    Color habitColor = Colors.grey;
    if (habit.color.contains('indigo')) habitColor = Colors.indigo;
    if (habit.color.contains('red')) habitColor = Colors.red;
    if (habit.color.contains('green')) habitColor = Colors.green;
    if (habit.color.contains('blue')) habitColor = Colors.blue;
    if (habit.color.contains('orange')) habitColor = Colors.orange;

    return Card(
      elevation: 1,
      margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: ListTile(
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: habitColor.withOpacity(0.2),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Center(
            child: Icon(Icons.repeat, color: habitColor),
          ),
        ),
        title: Text(habit.title, style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text("${habit.streak} day streak"),
        trailing: IconButton(
          icon: Icon(
            isCompletedToday ? Icons.check_circle : Icons.circle_outlined,
            color: isCompletedToday ? habitColor : Colors.grey,
            size: 32,
          ),
          onPressed: () {
            final newValue = isCompletedToday ? 0.0 : habit.goal.target;
            ref.read(habitsProvider.notifier).updateHabitProgress(habit.id, todayKey, newValue);
          },
        ),
      ),
    );
  }
}
