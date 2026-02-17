import 'package:flutter/material.dart';
import '../../core/models/models.dart';

class RoutineCard extends StatelessWidget {
  final Routine routine;
  final VoidCallback onTap;

  const RoutineCard({
    super.key,
    required this.routine,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    // Basic color handling, defaulting to indigo if not parsed
    // In a real app, use a color parser utility
    Color cardColor = Colors.indigo.shade100;
    if (routine.color.contains('indigo')) cardColor = Colors.indigo.shade100;
    if (routine.color.contains('red')) cardColor = Colors.red.shade100;
    if (routine.color.contains('green')) cardColor = Colors.green.shade100;
    if (routine.color.contains('blue')) cardColor = Colors.blue.shade100;

    return Card(
      color: cardColor,
      margin: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                routine.title,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(
                "${routine.steps.length} steps",
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 4,
                children: routine.steps.take(3).map((step) {
                  return Chip(
                    label: Text(
                      step.title,
                      style: const TextStyle(fontSize: 10),
                    ),
                    visualDensity: VisualDensity.compact,
                  );
                }).toList(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
