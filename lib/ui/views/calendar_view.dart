import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:table_calendar/table_calendar.dart';
import '../../core/providers.dart';
import '../../core/models/models.dart';
import '../widgets/task_card.dart';
import '../widgets/routine_card.dart';
import 'routine_player_view.dart';

class CalendarView extends ConsumerStatefulWidget {
  const CalendarView({super.key});

  @override
  ConsumerState<CalendarView> createState() => _CalendarViewState();
}

class _CalendarViewState extends ConsumerState<CalendarView> {
  CalendarFormat _calendarFormat = CalendarFormat.month;
  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;

  @override
  void initState() {
    super.initState();
    _selectedDay = _focusedDay;
  }

  @override
  Widget build(BuildContext context) {
    final tasks = ref.watch(tasksProvider);
    final routines = ref.watch(routinesProvider);

    // Helper to get events for a day
    List<dynamic> _getEventsForDay(DateTime day) {
        final dayTasks = tasks.filterTasksForDay(day);
        final dayRoutines = routines.filterRoutinesForDay(day);
        return [...dayTasks, ...dayRoutines];
    }

    final selectedEvents = _getEventsForDay(_selectedDay!);

    return Scaffold(
      appBar: AppBar(title: const Text("Calendar")),
      body: Column(
        children: [
          TableCalendar(
            firstDay: DateTime.utc(2020, 10, 16),
            lastDay: DateTime.utc(2030, 3, 14),
            focusedDay: _focusedDay,
            calendarFormat: _calendarFormat,
            selectedDayPredicate: (day) {
              return isSameDay(_selectedDay, day);
            },
            onDaySelected: (selectedDay, focusedDay) {
              if (!isSameDay(_selectedDay, selectedDay)) {
                setState(() {
                  _selectedDay = selectedDay;
                  _focusedDay = focusedDay;
                });
              }
            },
            onFormatChanged: (format) {
              if (_calendarFormat != format) {
                setState(() {
                  _calendarFormat = format;
                });
              }
            },
            onPageChanged: (focusedDay) {
              _focusedDay = focusedDay;
            },
            eventLoader: _getEventsForDay,
          ),
          const SizedBox(height: 8.0),
          Expanded(
            child: ListView.builder(
              itemCount: selectedEvents.length,
              itemBuilder: (context, index) {
                final event = selectedEvents[index];
                if (event is Task) {
                    return TaskCard(task: event);
                } else if (event is Routine) {
                    return RoutineCard(
                        routine: event, 
                        onTap: () {
                             ref.read(routinePlayerProvider.notifier).startRoutine(event);
                             Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const RoutinePlayerView()),
                            );
                        }
                    );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
        ],
      ),
    );
  }
}

extension TaskDateFilters on List<Task> {
    List<Task> filterTasksForDay(DateTime day) {
        // Simplified filter: checks if task created or scheduled for this day
        // Real implementation needs recurrence logic
        return where((t) {
            if (t.startTime != null) {
                final date = DateTime.fromMillisecondsSinceEpoch(t.startTime!);
                return isSameDay(date, day);
            }
            final created = DateTime.fromMillisecondsSinceEpoch(t.createdAt);
            return isSameDay(created, day);
        }).toList();
    }
}

extension RoutineDateFilters on List<Routine> {
    List<Routine> filterRoutinesForDay(DateTime day) {
         return where((r) {
             // Routines usually repeat, simplified check for now
             if (r.startTime != null) {
                  final date = DateTime.fromMillisecondsSinceEpoch(r.startTime!);
                  return isSameDay(date, day);
             }
             return false;
        }).toList();
    }
}
