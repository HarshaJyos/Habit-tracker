import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../core/models/models.dart'; // for Priority
import '../../core/models/secondary_models.dart';
import '../../core/providers.dart';
import '../widgets/project_card.dart';

class ProjectView extends ConsumerWidget {
  const ProjectView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final projects = ref.watch(projectsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text("Projects")),
      body: projects.isEmpty
          ? const Center(child: Text("No projects. Start something big!"))
          : ListView.builder(
              itemCount: projects.length,
              itemBuilder: (context, index) {
                return ProjectCard(project: projects[index]);
              },
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddProjectDialog(context, ref),
        child: const Icon(Icons.add),
      ),
    );
  }

  void _showAddProjectDialog(BuildContext context, WidgetRef ref) {
    final titleController = TextEditingController();
    final descController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("New Project"),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleController, decoration: const InputDecoration(labelText: "Title")),
            TextField(controller: descController, decoration: const InputDecoration(labelText: "Description")),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text("Cancel")),
          ElevatedButton(
            onPressed: () {
              if (titleController.text.isNotEmpty) {
                 final now = DateTime.now().millisecondsSinceEpoch;
                 final newProject = Project(
                    id: const Uuid().v4(),
                    title: titleController.text,
                    description: descController.text,
                    startDate: now,
                    dueDate: now + 604800000, // +1 week
                    color: "bg-blue-500",
                    status: "active",
                    priority: Priority.medium,
                    createdAt: now,
                 );
                 ref.read(projectsProvider.notifier).addProject(newProject);
                 Navigator.pop(context);
              }
            },
            child: const Text("Create"),
          )
        ],
      ),
    );
  }
}
