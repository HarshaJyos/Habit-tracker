import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../core/models/secondary_models.dart';
import '../../core/providers.dart';
import '../widgets/note_card.dart';

class NotesView extends ConsumerWidget {
  const NotesView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notes = ref.watch(notesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text("Notes")),
      body: notes.isEmpty
          ? const Center(child: Text("No notes. Capture your thoughts!"))
          : GridView.builder(
              padding: const EdgeInsets.all(8),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
              ),
              itemCount: notes.length,
              itemBuilder: (context, index) {
                return NoteCard(note: notes[index]);
              },
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddNoteDialog(context, ref),
        child: const Icon(Icons.add),
      ),
    );
  }

  void _showAddNoteDialog(BuildContext context, WidgetRef ref) {
      final titleController = TextEditingController();
      final contentController = TextEditingController();

      showDialog(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text("New Note"),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
               TextField(controller: titleController, decoration: const InputDecoration(labelText: "Title (Optional)")),
               TextField(controller: contentController, decoration: const InputDecoration(labelText: "Content"), maxLines: 4),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text("Cancel")),
             ElevatedButton(
            onPressed: () {
              if (contentController.text.isNotEmpty) {
                 final now = DateTime.now().millisecondsSinceEpoch;
                 final newNote = Note(
                    id: const Uuid().v4(),
                    title: titleController.text,
                    content: contentController.text,
                    type: 'text',
                    isPinned: false,
                    color: "bg-yellow-100",
                    createdAt: now,
                    updatedAt: now,
                 );
                 ref.read(notesProvider.notifier).addNote(newNote);
                 Navigator.pop(context);
              }
            },
            child: const Text("Save"),
          )
          ],
        ),
      );
  }
}
