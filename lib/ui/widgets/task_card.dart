import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/models/models.dart';
import '../../core/providers.dart';

class TaskCard extends ConsumerWidget {
  final Task task;

  const TaskCard({super.key, required this.task});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      elevation: 2,
      margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: ListTile(
        leading: Checkbox(
          value: task.isCompleted,
          onChanged: (value) {
            final updatedTask = Task(
              id: task.id,
              title: task.title,
              isCompleted: value ?? false,
              priority: task.priority,
              category: task.category,
              projectId: task.projectId,
              createdAt: task.createdAt,
              completedAt: value == true ? DateTime.now().millisecondsSinceEpoch : null,
              startTime: task.startTime,
              duration: task.duration,
              color: task.color,
              deletedAt: task.deletedAt,
              archivedAt: task.archivedAt,
              description: task.description,
              subtasks: task.subtasks,
              reminders: task.reminders,
              recurrence: task.recurrence,
              seriesId: task.seriesId,
            );
            ref.read(tasksProvider.notifier).updateTask(updatedTask);
          },
        ),
        title: Text(
          task.title,
          style: TextStyle(
            decoration: task.isCompleted ? TextDecoration.lineThrough : null,
            color: task.isCompleted ? Colors.grey : null,
          ),
        ),
        subtitle: task.description != null && task.description!.isNotEmpty
            ? Text(
                task.description!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              )
            : null,
        trailing: PopupMenuButton<String>(
          onSelected: (value) {
            if (value == 'delete') {
              ref.read(tasksProvider.notifier).deleteTask(task.id);
            }
          },
          itemBuilder: (context) => [
            const PopupMenuItem(
              value: 'delete',
              child: Text('Delete'),
            ),
          ],
        ),
      ),
    );
  }
}
