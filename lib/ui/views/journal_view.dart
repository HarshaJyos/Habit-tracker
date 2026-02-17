import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../core/models/secondary_models.dart';
import '../../core/providers.dart';
import '../widgets/journal_card.dart';

class JournalView extends ConsumerWidget {
  const JournalView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final entries = ref.watch(journalProvider);

    return Scaffold(
      appBar: AppBar(title: const Text("Journal")),
      body: entries.isEmpty
          ? const Center(child: Text("No entries. Write something!"))
          : ListView.builder(
              itemCount: entries.length,
              itemBuilder: (context, index) {
                return JournalCard(entry: entries[index]);
              },
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddEntryDialog(context, ref),
        child: const Icon(Icons.edit),
      ),
    );
  }

  void _showAddEntryDialog(BuildContext context, WidgetRef ref) {
    final titleController = TextEditingController();
    final contentController = TextEditingController();
    Mood selectedMood = Mood.neutral;

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setState) => AlertDialog(
          title: const Text("New Entry"),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButton<Mood>(
                  value: selectedMood,
                  onChanged: (Mood? newValue) {
                    if (newValue != null) {
                      setState(() => selectedMood = newValue);
                    }
                  },
                  items: Mood.values.map<DropdownMenuItem<Mood>>((Mood value) {
                    return DropdownMenuItem<Mood>(
                      value: value,
                      child: Text(value.toString().split('.').last),
                    );
                  }).toList(),
                ),
                TextField(
                  controller: titleController,
                  decoration: const InputDecoration(labelText: "Title (Optional)"),
                ),
                TextField(
                  controller: contentController,
                  decoration: const InputDecoration(labelText: "How are you checking in?"),
                  maxLines: 3,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text("Cancel"),
            ),
            ElevatedButton(
              onPressed: () {
                if (contentController.text.isNotEmpty) {
                  final newEntry = JournalEntry(
                    id: const Uuid().v4(),
                    title: titleController.text,
                    content: contentController.text,
                    mood: selectedMood,
                    tags: [], // Add tags logic later
                    createdAt: DateTime.now().millisecondsSinceEpoch,
                  );
                  ref.read(journalProvider.notifier).addEntry(newEntry);
                  Navigator.pop(context);
                }
              },
              child: const Text("Save"),
            ),
          ],
        ),
      ),
    );
  }
}
