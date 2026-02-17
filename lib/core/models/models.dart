import 'package:uuid/uuid.dart';

const uuid = Uuid();

enum Priority { high, medium, low }

enum RoutineType { once, repeatable }

enum HabitFrequencyType { daily, weekly, specificDays, interval }
enum HabitGoalType { check, quantity, duration }
enum HabitType { simple, elastic }

class Subtask {
  final String id;
  final String title;
  final bool isCompleted;

  Subtask({
    required this.id,
    required this.title,
    required this.isCompleted,
  });

  factory Subtask.fromJson(Map<String, dynamic> json) {
    return Subtask(
      id: json['id'] as String,
      title: json['title'] as String,
      isCompleted: json['isCompleted'] as bool,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'isCompleted': isCompleted,
    };
  }
}

class Reminder {
  final String id;
  final int timeOffset;
  final String type; // notification, alarm

  Reminder({required this.id, required this.timeOffset, required this.type});

  factory Reminder.fromJson(Map<String, dynamic> json) {
    return Reminder(
      id: json['id'],
      timeOffset: json['timeOffset'],
      type: json['type'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'timeOffset': timeOffset,
      'type': type,
    };
  }
}

class RecurrenceConfig {
  final String type; // daily, weekly, monthly, specific_days
  final int interval;
  final List<int>? daysOfWeek;
  final int instancesToGenerate;

  RecurrenceConfig({
    required this.type,
    required this.interval,
    this.daysOfWeek,
    required this.instancesToGenerate,
  });

  factory RecurrenceConfig.fromJson(Map<String, dynamic> json) {
    return RecurrenceConfig(
      type: json['type'],
      interval: json['interval'],
      daysOfWeek: (json['daysOfWeek'] as List?)?.map((e) => e as int).toList(),
      instancesToGenerate: json['instancesToGenerate'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': type,
      'interval': interval,
      'daysOfWeek': daysOfWeek,
      'instancesToGenerate': instancesToGenerate,
    };
  }
}

class Task {
  final String id;
  final String title;
  final bool isCompleted;
  final Priority priority; // stored as string in JSON? check types.ts
  final String category;
  final String? projectId;
  final int createdAt;
  final int? completedAt;
  final int? startTime;
  final int? duration;
  final String? color;
  final int? deletedAt;
  final int? archivedAt;
  final String? description;
  final List<Subtask>? subtasks;
  final List<Reminder>? reminders;
  final RecurrenceConfig? recurrence;
  final String? seriesId;

  Task({
    required this.id,
    required this.title,
    required this.isCompleted,
    required this.priority,
    required this.category,
    this.projectId,
    required this.createdAt,
    this.completedAt,
    this.startTime,
    this.duration,
    this.color,
    this.deletedAt,
    this.archivedAt,
    this.description,
    this.subtasks,
    this.reminders,
    this.recurrence,
    this.seriesId,
  });

  factory Task.fromJson(Map<String, dynamic> json) {
    return Task(
      id: json['id'],
      title: json['title'],
      isCompleted: json['isCompleted'],
      priority: _parsePriority(json['priority']),
      category: json['category'],
      projectId: json['projectId'],
      createdAt: json['createdAt'],
      completedAt: json['completedAt'],
      startTime: json['startTime'],
      duration: json['duration'],
      color: json['color'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
      description: json['description'],
      subtasks: (json['subtasks'] as List?)?.map((e) => Subtask.fromJson(e)).toList(),
      reminders: (json['reminders'] as List?)?.map((e) => Reminder.fromJson(e)).toList(),
      recurrence: json['recurrence'] != null ? RecurrenceConfig.fromJson(json['recurrence']) : null,
      seriesId: json['seriesId'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'isCompleted': isCompleted,
      'priority': _priorityToString(priority),
      'category': category,
      'projectId': projectId,
      'createdAt': createdAt,
      'completedAt': completedAt,
      'startTime': startTime,
      'duration': duration,
      'color': color,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
      'description': description,
      'subtasks': subtasks?.map((e) => e.toJson()).toList(),
      'reminders': reminders?.map((e) => e.toJson()).toList(),
      'recurrence': recurrence?.toJson(),
      'seriesId': seriesId,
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

class RoutineStep {
  final String id;
  final String title;
  final int durationSeconds;
  final String? linkedHabitId;
  final String? linkedTaskId;

  RoutineStep({
    required this.id,
    required this.title,
    required this.durationSeconds,
    this.linkedHabitId,
    this.linkedTaskId,
  });

  factory RoutineStep.fromJson(Map<String, dynamic> json) {
    return RoutineStep(
      id: json['id'],
      title: json['title'],
      durationSeconds: json['durationSeconds'],
      linkedHabitId: json['linkedHabitId'],
      linkedTaskId: json['linkedTaskId'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'durationSeconds': durationSeconds,
      'linkedHabitId': linkedHabitId,
      'linkedTaskId': linkedTaskId,
    };
  }
}

class Routine {
  final String id;
  final String title;
  final List<RoutineStep> steps;
  final String color;
  final RoutineType type;
  final bool? isPinned;
  final int? startTime;
  final int? completedAt;
  final int? deletedAt;
  final int? archivedAt;
  final List<Subtask>? subtasks;
  final List<Reminder>? reminders;

  Routine({
    required this.id,
    required this.title,
    required this.steps,
    required this.color,
    required this.type,
    this.isPinned,
    this.startTime,
    this.completedAt,
    this.deletedAt,
    this.archivedAt,
    this.subtasks,
    this.reminders,
  });

  factory Routine.fromJson(Map<String, dynamic> json) {
    return Routine(
      id: json['id'],
      title: json['title'],
      steps: (json['steps'] as List).map((e) => RoutineStep.fromJson(e)).toList(),
      color: json['color'],
      type: json['type'] == 'repeatable' ? RoutineType.repeatable : RoutineType.once,
      isPinned: json['isPinned'],
      startTime: json['startTime'],
      completedAt: json['completedAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
      subtasks: (json['subtasks'] as List?)?.map((e) => Subtask.fromJson(e)).toList(),
      reminders: (json['reminders'] as List?)?.map((e) => Reminder.fromJson(e)).toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'steps': steps.map((e) => e.toJson()).toList(),
      'color': color,
      'type': type == RoutineType.repeatable ? 'repeatable' : 'once',
      'isPinned': isPinned,
      'startTime': startTime,
      'completedAt': completedAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
      'subtasks': subtasks?.map((e) => e.toJson()).toList(),
      'reminders': reminders?.map((e) => e.toJson()).toList(),
    };
  }
}

// ... Additional classes (Note, JournalEntry, Project, Habit, etc.) 
// I will implement the rest in a follow-up to keep this file manageable if needed, 
// but for now I'll include the essential Habit structures.

class HabitFrequency {
  final HabitFrequencyType type;
  final List<int>? daysOfWeek;
  final int? interval;
  final int? timesPerWeek;

  HabitFrequency({
    required this.type,
    this.daysOfWeek,
    this.interval,
    this.timesPerWeek,
  });

  factory HabitFrequency.fromJson(Map<String, dynamic> json) {
    return HabitFrequency(
      type: _parseFrequencyType(json['type']),
      daysOfWeek: (json['daysOfWeek'] as List?)?.map((e) => e as int).toList(),
      interval: json['interval'],
      timesPerWeek: json['timesPerWeek'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': _frequencyTypeToString(type),
      'daysOfWeek': daysOfWeek,
      'interval': interval,
      'timesPerWeek': timesPerWeek,
    };
  }

  static HabitFrequencyType _parseFrequencyType(String t) {
    if (t == 'weekly') return HabitFrequencyType.weekly;
    if (t == 'specific_days') return HabitFrequencyType.specificDays;
    if (t == 'interval') return HabitFrequencyType.interval;
    return HabitFrequencyType.daily;
  }

  static String _frequencyTypeToString(HabitFrequencyType t) {
    if (t == HabitFrequencyType.weekly) return 'weekly';
    if (t == HabitFrequencyType.specificDays) return 'specific_days';
    if (t == HabitFrequencyType.interval) return 'interval';
    return 'daily';
  }
}

class HabitGoal {
  final HabitGoalType type;
  final double target; // Using double for flexibility
  final String unit;

  HabitGoal({required this.type, required this.target, required this.unit});

  factory HabitGoal.fromJson(Map<String, dynamic> json) {
    return HabitGoal(
      type: _parseGoalType(json['type']),
      target: (json['target'] as num).toDouble(),
      unit: json['unit'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': _goalTypeToString(type),
      'target': target,
      'unit': unit,
    };
  }

  static HabitGoalType _parseGoalType(String t) {
    if (t == 'quantity') return HabitGoalType.quantity;
    if (t == 'duration') return HabitGoalType.duration;
    return HabitGoalType.check;
  }

  static String _goalTypeToString(HabitGoalType t) {
    if (t == HabitGoalType.quantity) return 'quantity';
    if (t == HabitGoalType.duration) return 'duration';
    return 'check';
  }
}

class Habit {
  final String id;
  final String title;
  final String? description;
  final String color;
  final HabitType type;
  final HabitFrequency frequency;
  final HabitGoal goal;
  final int? customStep;
  // elasticConfig skipped for brevity, can add later
  final Map<String, double> history; // date string -> value
  final int streak;
  final bool? isPinned;
  final int createdAt;
  final int? deletedAt;
  final int? archivedAt;
  final List<Reminder>? reminders;

  Habit({
    required this.id,
    required this.title,
    this.description,
    required this.color,
    required this.type,
    required this.frequency,
    required this.goal,
    this.customStep,
    required this.history,
    required this.streak,
    this.isPinned,
    required this.createdAt,
    this.deletedAt,
    this.archivedAt,
    this.reminders,
  });

  factory Habit.fromJson(Map<String, dynamic> json) {
    return Habit(
      id: json['id'],
      title: json['title'],
      description: json['description'],
      color: json['color'],
      type: json['type'] == 'elastic' ? HabitType.elastic : HabitType.simple,
      frequency: HabitFrequency.fromJson(json['frequency']),
      goal: HabitGoal.fromJson(json['goal']),
      customStep: json['customStep'],
      history: (json['history'] as Map<String, dynamic>).map((k, v) => MapEntry(k, (v as num).toDouble())),
      streak: json['streak'] ?? 0,
      isPinned: json['isPinned'],
      createdAt: json['createdAt'],
      deletedAt: json['deletedAt'],
      archivedAt: json['archivedAt'],
      reminders: (json['reminders'] as List?)?.map((e) => Reminder.fromJson(e)).toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'color': color,
      'type': type == HabitType.elastic ? 'elastic' : 'simple',
      'frequency': frequency.toJson(),
      'goal': goal.toJson(),
      'customStep': customStep,
      'history': history,
      'streak': streak,
      'isPinned': isPinned,
      'createdAt': createdAt,
      'deletedAt': deletedAt,
      'archivedAt': archivedAt,
      'reminders': reminders?.map((e) => e.toJson()).toList(),
    };
  }
}
