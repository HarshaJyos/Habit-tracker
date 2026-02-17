import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';
import '../models/secondary_models.dart';

class StorageService {
  static const String TASKS_KEY = 'lifeflow_tasks';
  static const String ROUTINES_KEY = 'lifeflow_routines';
  static const String JOURNAL_KEY = 'lifeflow_journal';
  static const String NOTES_KEY = 'lifeflow_notes';
  static const String PROJECTS_KEY = 'lifeflow_projects';
  static const String HABITS_KEY = 'lifeflow_habits';

  Future<void> saveTasks(List<Task> tasks) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(tasks.map((e) => e.toJson()).toList());
    await prefs.setString(TASKS_KEY, data);
  }

  Future<List<Task>> loadTasks() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(TASKS_KEY);
    if (data == null) return [];
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => Task.fromJson(e)).toList();
  }

  Future<void> saveRoutines(List<Routine> routines) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(routines.map((e) => e.toJson()).toList());
    await prefs.setString(ROUTINES_KEY, data);
  }

  Future<List<Routine>> loadRoutines() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(ROUTINES_KEY);
    if (data == null) {
      // Default routines if needed
      return [];
    }
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => Routine.fromJson(e)).toList();
  }

  Future<void> saveHabits(List<Habit> habits) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(habits.map((e) => e.toJson()).toList());
    await prefs.setString(HABITS_KEY, data);
  }

  Future<List<Habit>> loadHabits() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(HABITS_KEY);
    if (data == null) return [];
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => Habit.fromJson(e)).toList();
  }

  Future<void> saveJournal(List<JournalEntry> entries) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(entries.map((e) => e.toJson()).toList());
    await prefs.setString(JOURNAL_KEY, data);
  }

  Future<List<JournalEntry>> loadJournal() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(JOURNAL_KEY);
    if (data == null) return [];
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => JournalEntry.fromJson(e)).toList();
  }

  // Projects, Notes, etc. follow the same pattern
  Future<void> saveProjects(List<Project> projects) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(projects.map((e) => e.toJson()).toList());
    await prefs.setString(PROJECTS_KEY, data);
  }

  Future<List<Project>> loadProjects() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(PROJECTS_KEY);
    if (data == null) return [];
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => Project.fromJson(e)).toList();
  }

    Future<void> saveNotes(List<Note> notes) async {
    final prefs = await SharedPreferences.getInstance();
    final String data = json.encode(notes.map((e) => e.toJson()).toList());
    await prefs.setString(NOTES_KEY, data);
  }

  Future<List<Note>> loadNotes() async {
    final prefs = await SharedPreferences.getInstance();
    final String? data = prefs.getString(NOTES_KEY);
    if (data == null) return [];
    final List<dynamic> jsonList = json.decode(data);
    return jsonList.map((e) => Note.fromJson(e)).toList();
  }
}
