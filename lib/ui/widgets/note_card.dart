import 'package:flutter/material.dart';
import '../../core/models/secondary_models.dart';

class NoteCard extends StatelessWidget {
  final Note note;

  const NoteCard({super.key, required this.note});

  @override
  Widget build(BuildContext context) {
    return Card(
      color: Colors.amber.shade100, // Classic note color
      margin: const EdgeInsets.all(8),
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (note.title.isNotEmpty)
               Text(note.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 8),
            Text(
              note.content,
              maxLines: 4, 
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 14),
            ),
             if (note.type == 'list' && note.items != null)
                ...note.items!.take(3).map((item) => Row(
                  children: [
                    Icon(item.isDone ? Icons.check_box : Icons.check_box_outline_blank, size: 14),
                    const SizedBox(width: 4),
                    Expanded(child: Text(item.text, maxLines: 1, overflow: TextOverflow.ellipsis)),
                  ],
                )),
          ],
        ),
      ),
    );
  }
}
