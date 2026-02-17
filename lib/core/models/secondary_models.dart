import 'models.dart';



// Checked content, will add if missing.nd to models.dart. 
// For now, I will create a second file for these to avoid one massive file, 
// but in a real app, I'd probably organize by feature. 
// Let's call this `lib/core/models/models_part2.dart` or just append to `models.dart` 
// via a multi-edit if it was small, but since `models.dart` was created above,
// I'll create `lib/core/models/secondary_models.dart`.

enum Mood { awesome, good, neutral, bad, awful }

class JournalEntry {
  final String id;
  final String title;
  final String content;
  final Mood mood;
  final List<String> tags;
  final List<String>? images;
  final String? image; // cover image?
  final String? cardColor;
  final String? textColor;
  final int createdAt;
  final int? deletedAt;
  final int? archivedAt;

  JournalEntry({
    required this.id,
    required this.title,
    required this.content,
    required this.mood,
    required this.tags,
    this.images,
    this.image,
    this.cardColor,
    this.textColor,
    required this.createdAt,
    this.deletedAt,
    this.archivedAt,
  });

  factory JournalEntry.fromJson(Map<String, dynamic> json) {
    return JournalEntry(
      id: json['id'],
      title: json['title'],
      content: json['content'],
      mood: _parseMood(json['mood']),
      tags: (json['tags'] as List).map((e) => e as String).toList(),
      images: (json['images'] as List?)?.map((e) => e as String).toList(),
      image: json['image'],
      cardColor: json['cardColor'],
      textColor: json['textColor'],
      createdAt: json['createdAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'content': content,
      'mood': _moodToString(mood),
      'tags': tags,
      'images': images,
      'image': image,
      'cardColor': cardColor,
      'textColor': textColor,
      'createdAt': createdAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
    };
  }

  static Mood _parseMood(String m) {
    if (m == 'awesome') return Mood.awesome;
    if (m == 'good') return Mood.good;
    if (m == 'bad') return Mood.bad;
    if (m == 'awful') return Mood.awful;
    return Mood.neutral;
  }

  static String _moodToString(Mood m) {
    return m.toString().split('.').last;
  }
}

class NoteItem {
  final String id;
  final String text;
  final bool isDone;

  NoteItem({required this.id, required this.text, required this.isDone});

  factory NoteItem.fromJson(Map<String, dynamic> json) {
    return NoteItem(
      id: json['id'],
      text: json['text'],
      isDone: json['isDone'],
    );
  }

  Map<String, dynamic> toJson() => {'id': id, 'text': text, 'isDone': isDone};
}

class Note {
  final String id;
  final String title;
  final String content;
  final String type; // text, list, mixed
  final List<NoteItem>? items;
  final List<String>? images;
  final bool isPinned;
  final String color;
  final int createdAt;
  final int updatedAt;
  final int? deletedAt;
  final int? archivedAt;

  Note({
    required this.id,
    required this.title,
    required this.content,
    required this.type,
    this.items,
    this.images,
    required this.isPinned,
    required this.color,
    required this.createdAt,
    required this.updatedAt,
    this.deletedAt,
    this.archivedAt,
  });

  factory Note.fromJson(Map<String, dynamic> json) {
    return Note(
      id: json['id'],
      title: json['title'],
      content: json['content'],
      type: json['type'],
      items: (json['items'] as List?)?.map((e) => NoteItem.fromJson(e)).toList(),
      images: (json['images'] as List?)?.map((e) => e as String).toList(),
      isPinned: json['isPinned'],
      color: json['color'],
      createdAt: json['createdAt'],
      updatedAt: json['updatedAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'content': content,
      'type': type,
      'items': items?.map((e) => e.toJson()).toList(),
      'images': images,
      'isPinned': isPinned,
      'color': color,
      'createdAt': createdAt,
      'updatedAt': updatedAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
    };
  }
}



// ... (other classes)

class Project {
  final String id;
  final String title;
  final String description;
  final int startDate;
  final int dueDate;
  final String color;
  final String status; // active, completed, on-hold
  final Priority priority;
  final bool? isPinned;
  final int createdAt;
  final int? deletedAt;
  final int? archivedAt;
  final List<Note>? notes;
  final List<Reminder>? reminders;

  Project({
    required this.id,
    required this.title,
    required this.description,
    required this.startDate,
    required this.dueDate,
    required this.color,
    required this.status,
    required this.priority,
    this.isPinned,
    required this.createdAt,
    this.deletedAt,
    this.archivedAt,
    this.notes,
    this.reminders,
  });

  factory Project.fromJson(Map<String, dynamic> json) {
    return Project(
      id: json['id'],
      title: json['title'],
      description: json['description'],
      startDate: json['startDate'],
      dueDate: json['dueDate'],
      color: json['color'],
      status: json['status'],
      priority: _parsePriority(json['priority']),
      isPinned: json['isPinned'],
      createdAt: json['createdAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
      notes: (json['notes'] as List?)?.map((e) => Note.fromJson(e)).toList(),
      reminders: (json['reminders'] as List?)?.map((e) => Reminder.fromJson(e)).toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'startDate': startDate,
      'dueDate': dueDate,
      'color': color,
      'status': status,
      'priority': _priorityToString(priority),
      'isPinned': isPinned,
      'createdAt': createdAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
      'notes': notes?.map((e) => e.toJson()).toList(),
      'reminders': reminders?.map((e) => e.toJson()).toList(),
    };
  }

  static Priority _parsePriority(String p) {
    if (p == 'High') return Priority.high;
    if (p == 'Medium') return Priority.medium;
    return Priority.low;
  }

  static String _priorityToString(Priority p) {
    if (p == Priority.high) return 'High';
    if (p == Priority.medium) return 'Medium';
    return 'Low';
  }
}


class Dump {
  final String id;
  final String title;
  final String description;
  final int createdAt;
  final int? deletedAt;
  final int? archivedAt;

  Dump({
    required this.id,
    required this.title,
    required this.description,
    required this.createdAt,
    this.deletedAt,
    this.archivedAt,
  });

  factory Dump.fromJson(Map<String, dynamic> json) {
    return Dump(
      id: json['id'],
      title: json['title'],
      description: json['description'],
      createdAt: json['createdAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'createdAt': createdAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
    };
  }
}

class FocusSession {
  final String id;
  final int startTime;
  final int endTime;
  final int durationSeconds;
  final String routineId;
  final String routineTitle;
  final int completedSteps;
  final int totalSteps;
  // logs skipped for now or add if needed, just basic analytics first

  FocusSession({
    required this.id,
    required this.startTime,
    required this.endTime,
    required this.durationSeconds,
    required this.routineId,
    required this.routineTitle,
    required this.completedSteps,
    required this.totalSteps,
  });

  factory FocusSession.fromJson(Map<String, dynamic> json) {
    return FocusSession(
      id: json['id'],
      startTime: json['startTime'],
      endTime: json['endTime'],
      durationSeconds: json['durationSeconds'],
      routineId: json['routineId'],
      routineTitle: json['routineTitle'],
      completedSteps: json['completedSteps'],
      totalSteps: json['totalSteps'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'startTime': startTime,
      'endTime': endTime,
      'durationSeconds': durationSeconds,
      'routineId': routineId,
      'routineTitle': routineTitle,
      'completedSteps': completedSteps,
      'totalSteps': totalSteps,
    };
  }
}
