import 'package:flutter/material.dart';
import '../../core/models/secondary_models.dart';
import 'package:intl/intl.dart';

class JournalCard extends StatelessWidget {
  final JournalEntry entry;

  const JournalCard({super.key, required this.entry});

  @override
  Widget build(BuildContext context) {
    // Determine color based on mood
    Color moodColor = Colors.grey;
    switch (entry.mood) {
      case Mood.awesome: moodColor = Colors.green; break;
      case Mood.good: moodColor = Colors.lightGreen; break;
      case Mood.neutral: moodColor = Colors.blueGrey; break;
      case Mood.bad: moodColor = Colors.orange; break;
      case Mood.awful: moodColor = Colors.red; break;
    }

    return Card(
      elevation: 2,
      margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  DateFormat.yMMMd().add_jm().format(
                      DateTime.fromMillisecondsSinceEpoch(entry.createdAt)),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                Icon(Icons.circle, color: moodColor, size: 12),
              ],
            ),
            const SizedBox(height: 8),
            if (entry.title.isNotEmpty)
              Text(
                entry.title,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
            const SizedBox(height: 4),
            Text(entry.content),
            if (entry.tags.isNotEmpty) ...[
              const SizedBox(height: 8),
              Wrap(
                spacing: 4,
                children: entry.tags.map((tag) => Chip(
                  label: Text(tag, style: const TextStyle(fontSize: 10)),
                  visualDensity: VisualDensity.compact,
                  materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                )).toList(),
              ),
            ]
          ],
        ),
      ),
    );
  }
}
