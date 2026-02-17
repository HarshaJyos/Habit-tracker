import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons/lucide_icons.dart';
import '../../core/models/models.dart';
import '../../core/models/secondary_models.dart';
import '../../core/providers.dart';
import 'routine_player_view.dart';

class DashboardView extends ConsumerStatefulWidget {
  const DashboardView({super.key});

  @override
  ConsumerState<DashboardView> createState() => _DashboardViewState();
}

class _DashboardViewState extends ConsumerState<DashboardView> {
  String _timeRange = 'Week'; // Day, Week, Month, Year

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final dateStr = DateFormat('EEEE, MMMM d').format(now);

    return Scaffold(
      backgroundColor: Colors.grey[50],
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0), // md:p-8 in React is approx 32, but 16 is standard mobile
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            _buildHeader(context, dateStr),
            const SizedBox(height: 24),

            // Quick Actions
            _buildQuickActions(context),
            const SizedBox(height: 24),

            // Charts Grid (Responsive)
            LayoutBuilder(builder: (context, constraints) {
               // lg:grid-cols-3 gap-6
               // We can use a Wrap or Column for mobile, Row/Grid for desktop
               final isDesktop = constraints.maxWidth >= 1024;
               
               if (isDesktop) {
                 return Row(
                   crossAxisAlignment: CrossAxisAlignment.start,
                   children: [
                     Expanded(
                       flex: 2,
                       child: Column(
                         children: [
                           _buildActivityChart(), // Activity Level
                           const SizedBox(height: 24),
                           _buildMoodChart(),     // Mood Trends
                         ],
                       ),
                     ),
                     const SizedBox(width: 24),
                     Expanded(
                       flex: 1,
                       child: Column(
                         children: [
                           _buildFocusBreakdown(), // Focus Breakdown
                           const SizedBox(height: 24),
                           _buildActivityFeed(),   // Activity Feed
                         ],
                       ),
                     ),
                   ],
                 );
               } else {
                 return Column(
                   children: [
                     _buildActivityChart(),
                     const SizedBox(height: 24),
                     _buildFocusBreakdown(),
                     const SizedBox(height: 24),
                     _buildMoodChart(),
                     const SizedBox(height: 24),
                     _buildActivityFeed(),
                   ],
                 );
               }
            }),
             
            const SizedBox(height: 100), // Bottom padding
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context, String dateStr) { // Added context
    return LayoutBuilder(
      builder: (context, constraints) {
        final isMobile = constraints.maxWidth < 500;
        
        return Flex(
          direction: isMobile ? Axis.vertical : Axis.horizontal,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: isMobile ? CrossAxisAlignment.start : CrossAxisAlignment.end,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                 const Text("Dashboard", style: TextStyle(fontSize: 32, fontWeight: FontWeight.bold, letterSpacing: -1, color: Colors.black87)),
                 Text(dateStr, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500, color: Colors.grey)),
              ],
            ),
            if (isMobile) const SizedBox(height: 16),
            // Time Range Selector
             Container(
                width: isMobile ? double.infinity : null,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                padding: const EdgeInsets.all(4),
                child: isMobile 
                  ? GridView.count(
                      crossAxisCount: 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      childAspectRatio: 3,
                      mainAxisSpacing: 4,
                      crossAxisSpacing: 4,
                      children: ['Day', 'Week', 'Month', 'Year'].map((range) => _buildTimeRangeOption(range)).toList(),
                    )
                  : Row(
                      mainAxisSize: MainAxisSize.min,
                      children: ['Day', 'Week', 'Month', 'Year'].map((range) => _buildTimeRangeOption(range)).toList(),
                   ),
             ),
          ],
        );
      }
    );
  }

  Widget _buildTimeRangeOption(String range) {
     final isSelected = _timeRange == range;
     return InkWell(
       onTap: () => setState(() => _timeRange = range),
       borderRadius: BorderRadius.circular(8),
       child: Container(
         padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
         alignment: Alignment.center,
         decoration: BoxDecoration(
           color: isSelected ? Theme.of(context).primaryColor : Colors.transparent,
           borderRadius: BorderRadius.circular(8),
           boxShadow: isSelected ? [BoxShadow(color: Theme.of(context).primaryColor.withOpacity(0.3), blurRadius: 4, offset: const Offset(0, 2))] : null,
         ),
         child: Text(
           range,
           style: TextStyle(
             fontSize: 12,
             fontWeight: FontWeight.bold,
             color: isSelected ? Colors.white : Colors.grey,
           ),
         ),
       ),
     );
  }

  Widget _buildQuickActions(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final isMobile = constraints.maxWidth < 600;
        return GridView.count(
          crossAxisCount: isMobile ? 2 : 4,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: 1.5, // Adjust aspect ratio
          mainAxisSpacing: 16,
          crossAxisSpacing: 16,
          children: [
            _buildQuickActionCard(
              context, 
              "Brain Dump", 
              "Unload your mind", 
              LucideIcons.brain, 
              Colors.amber.shade50, 
              Colors.amber.shade700, 
              Colors.amber.shade200,
              () => ref.read(currentViewProvider.notifier).state = 'dump',
            ),
            _buildQuickActionCard(
              context, 
              "Quick Task", 
              "Add to-do", 
              LucideIcons.plus, 
              Colors.blue.shade50, 
              Colors.blue.shade700, 
              Colors.blue.shade200,
              () => ref.read(currentViewProvider.notifier).state = 'tasks', // Ideally open dialog
            ),
             _buildQuickActionCard(
              context, 
              "Focus Now", 
              "Go to Routines", 
              LucideIcons.zap, 
              Colors.purple.shade50, 
              Colors.purple.shade700, 
              Colors.purple.shade200,
              () => ref.read(currentViewProvider.notifier).state = 'routines',
            ),
             _buildQuickActionCard(
              context, 
              "Log Mood", 
              "Check in", 
              LucideIcons.smile, 
              Colors.green.shade50, 
              Colors.green.shade700, 
              Colors.green.shade200,
              () => ref.read(currentViewProvider.notifier).state = 'journal',
            ),
          ],
        );
      }
    );
  }

  Widget _buildQuickActionCard(
    BuildContext context, 
    String title, 
    String subtitle, 
    IconData icon, 
    Color bgColor, 
    Color iconColor, 
    Color iconBgColor,
    VoidCallback onTap,
  ) {
    return Material(
      color: bgColor,
      // Removed borderRadius to fix assertion error
      shape: RoundedRectangleBorder(side: BorderSide(color: bgColor.withOpacity(0.5)), borderRadius: BorderRadius.circular(24)),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: iconBgColor,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(icon, color: iconColor, size: 24),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.black87)),
                  Text(subtitle, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w500, color: Colors.grey)),
                ],
              )
            ],
          ),
        ),
      ),
    );
  }


  // ... imports at top ...
  // This replace block targets methods inside the class
  
  List<double> _computeActivityData(List<Task> tasks, List<FocusSession> sessions) {
      // Simple 7-day activity data for "Week" view
      final now = DateTime.now();
      final today = DateTime(now.year, now.month, now.day);
      final data = List.filled(7, 0.0);
      
      for (int i = 0; i < 7; i++) {
          final date = today.subtract(Duration(days: 6 - i));
          final start = date.millisecondsSinceEpoch;
          final end = date.add(const Duration(days: 1)).millisecondsSinceEpoch;
          
          final completedTasks = tasks.where((t) => t.isCompleted && t.completedAt != null && t.completedAt! >= start && t.completedAt! < end).length;
          final sessionCount = sessions.where((s) => s.startTime >= start && s.startTime < end).length;
          
          data[i] = (completedTasks + sessionCount).toDouble();
      }
      return data;
  }

  Widget _buildActivityChart() {
    // Watch providers
    final tasks = ref.watch(tasksProvider);
    final sessions = ref.watch(focusSessionsProvider); // Need to make sure this is imported/available
    final data = _computeActivityData(tasks, sessions);
    final maxVal = data.reduce((curr, next) => curr > next ? curr : next);
    final maxY = maxVal > 0 ? maxVal + 2 : 5.0;

    return Container(
      height: 300,
      width: double.infinity,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(32), border: Border.all(color: Colors.grey.shade200)),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
            const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                    Row(
                        children: [
                            Icon(LucideIcons.barChart3, size: 20),
                            SizedBox(width: 8),
                            Text("Activity Level", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                        ]
                    ),
                     // Total could go here
                ]
            ),
            const SizedBox(height: 24),
            Expanded(
                child: BarChart(
                    BarChartData(
                        alignment: BarChartAlignment.spaceAround,
                        maxY: maxY,
                        barTouchData: BarTouchData(
                            enabled: true,
                            touchTooltipData: BarTouchTooltipData(
                                getTooltipColor: (group) => Colors.black,
                                getTooltipItem: (group, groupIndex, rod, rodIndex) {
                                    return BarTooltipItem(
                                        rod.toY.round().toString(),
                                        const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                                    );
                                }
                            ),
                        ),
                        titlesData: FlTitlesData(
                            show: true,
                            bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                    showTitles: true,
                                    getTitlesWidget: (value, meta) {
                                        final index = value.toInt();
                                        if (index < 0 || index >= 7) return const SizedBox.shrink();
                                        final now = DateTime.now();
                                        final date = now.subtract(Duration(days: 6 - index));
                                        return Padding(
                                            padding: const EdgeInsets.only(top: 8.0),
                                            child: Text(DateFormat('E').format(date).substring(0, 1), style: const TextStyle(color: Colors.grey, fontSize: 12, fontWeight: FontWeight.bold)),
                                        );
                                    },
                                    reservedSize: 30,
                                ),
                            ),
                            leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                            topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                            rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        ),
                        gridData: const FlGridData(show: false),
                        borderData: FlBorderData(show: false),
                        barGroups: data.asMap().entries.map((e) {
                            return BarChartGroupData(
                                x: e.key,
                                barRods: [
                                    BarChartRodData(
                                        toY: e.value,
                                        color: Colors.black,
                                        width: 16,
                                        borderRadius: BorderRadius.circular(4),
                                        backDrawRodData: BackgroundBarChartRodData(
                                            show: true,
                                            toY: maxY,
                                            color: Colors.grey.shade100,
                                        ),
                                    ),
                                ],
                            );
                        }).toList(),
                    ),
                ),
            ),
        ],
      ),
    );
  }


  List<Map<String, dynamic>> _computeMoodData(List<JournalEntry> entries) {
      final now = DateTime.now();
      final today = DateTime(now.year, now.month, now.day);
      final data = <Map<String, dynamic>>[];
      
      for (int i = 0; i < 7; i++) {
          final date = today.subtract(Duration(days: 6 - i));
          final start = date.millisecondsSinceEpoch;
          final end = date.add(const Duration(days: 1)).millisecondsSinceEpoch;
          
          final dayEntries = entries.where((e) => e.createdAt >= start && e.createdAt < end && e.deletedAt == null).toList();
          
          double avgMood = 0;
          Color color = Colors.grey.shade100;

          if (dayEntries.isNotEmpty) {
              final sum = dayEntries.fold(0, (acc, e) {
                   int val = 3;
                   switch (e.mood) {
                       case Mood.awesome: val = 5; break;
                       case Mood.good: val = 4; break;
                       case Mood.neutral: val = 3; break;
                       case Mood.bad: val = 2; break;
                       case Mood.awful: val = 1; break;
                   }
                   return acc + val;
              });
              avgMood = sum / dayEntries.length;
              
              if (avgMood >= 4.5) color = Colors.green;
              else if (avgMood >= 3.5) color = Colors.blue;
              else if (avgMood >= 2.5) color = Colors.grey;
              else if (avgMood >= 1.5) color = Colors.orange;
              else color = Colors.red;
          }
          
          data.add({'value': avgMood, 'color': color});
      }
      return data;
  }

  Widget _buildMoodChart() {
    final entries = ref.watch(journalProvider);
    final data = _computeMoodData(entries);

    return Container(
      height: 300,
       width: double.infinity,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(32), border: Border.all(color: Colors.grey.shade200)),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
             const Row(
                children: [
                    Icon(LucideIcons.smile, size: 20, color: Colors.orange), // Orange theme for mood
                    SizedBox(width: 8),
                    Text("Mood Trends", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                ]
            ),
            const SizedBox(height: 24),
            Expanded(
                child: BarChart(
                    BarChartData(
                        alignment: BarChartAlignment.spaceAround,
                        maxY: 5,
                        barTouchData: BarTouchData(
                            enabled: true,
                            touchTooltipData: BarTouchTooltipData(
                                getTooltipColor: (group) => group.barRods.first.color ?? Colors.black,
                                getTooltipItem: (group, groupIndex, rod, rodIndex) {
                                    return BarTooltipItem(
                                        rod.toY.toStringAsFixed(1),
                                        const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                                    );
                                }
                            ),
                        ),
                         titlesData: FlTitlesData(
                            show: true,
                            bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                    showTitles: true,
                                    getTitlesWidget: (value, meta) {
                                        final index = value.toInt();
                                        if (index < 0 || index >= 7) return const SizedBox.shrink();
                                        final now = DateTime.now();
                                        final date = now.subtract(Duration(days: 6 - index));
                                        return Padding(
                                            padding: const EdgeInsets.only(top: 8.0),
                                            child: Text(DateFormat('E').format(date).substring(0, 1), style: const TextStyle(color: Colors.grey, fontSize: 12, fontWeight: FontWeight.bold)),
                                        );
                                    },
                                    reservedSize: 30,
                                ),
                            ),
                            leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                            topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                            rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        ),
                        gridData: const FlGridData(show: false),
                        borderData: FlBorderData(show: false),
                        barGroups: data.asMap().entries.map((e) {
                             final val = e.value['value'] as double;
                             final color = e.value['color'] as Color;
                            return BarChartGroupData(
                                x: e.key,
                                barRods: [
                                    BarChartRodData(
                                        toY: val,
                                        color: color,
                                        width: 16,
                                        borderRadius: BorderRadius.circular(4),
                                        backDrawRodData: BackgroundBarChartRodData(
                                            show: true,
                                            toY: 5, // Max mood score
                                            color: Colors.grey.shade50,
                                        ),
                                    ),
                                ],
                            );
                        }).toList(),
                    ),
                ),
            ),
        ],
      ),
    );
  }


  Map<String, double> _computeFocusBreakdown(List<FocusSession> sessions) {
      final data = <String, double>{};
      for (final session in sessions) {
          data.update(session.routineTitle, (value) => value + session.durationSeconds, ifAbsent: () => session.durationSeconds.toDouble());
      }
      return data;
  }

  Widget _buildFocusBreakdown() {
    final sessions = ref.watch(focusSessionsProvider);
    final data = _computeFocusBreakdown(sessions);
    
    // Sort and take top 5
    final sortedEntries = data.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
    final topEntries = sortedEntries.take(5).toList();
    
    // Total duration for percentage
    final totalDuration = data.values.fold(0.0, (sum, val) => sum + val);

    return Container(
      height: 300,
       width: double.infinity,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(32), border: Border.all(color: Colors.grey.shade200)),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
             const Row(
                children: [
                    Icon(LucideIcons.pieChart, size: 20),
                    SizedBox(width: 8),
                    Text("Focus Breakdown", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                ]
            ),
            const SizedBox(height: 24),
            if (topEntries.isEmpty)
                const Expanded(child: Center(child: Text("No focus sessions yet", style: TextStyle(color: Colors.grey))))
            else
                Expanded(
                    child: Row(
                        children: [
                            Expanded(
                                flex: 1,
                                child: PieChart(
                                    PieChartData(
                                        sectionsSpace: 0,
                                        centerSpaceRadius: 40,
                                        sections: topEntries.asMap().entries.map((e) {
                                            final index = e.key;
                                            final entry = e.value;
                                            final isLarge = index == 0;
                                            final color = [
                                                Colors.purple,
                                                Colors.blue,
                                                Colors.green,
                                                Colors.orange,
                                                Colors.redAccent
                                            ][index % 5];
                                            
                                            return PieChartSectionData(
                                                color: color,
                                                value: entry.value,
                                                title: '${(entry.value / totalDuration * 100).toStringAsFixed(0)}%',
                                                radius: isLarge ? 50 : 40,
                                                titleStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white),
                                            );
                                        }).toList(),
                                    ),
                                ),
                            ),
                            const SizedBox(width: 24),
                            Expanded(
                                flex: 1,
                                child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: topEntries.asMap().entries.map((e) {
                                         final index = e.key;
                                         final entry = e.value;
                                          final color = [
                                                Colors.purple,
                                                Colors.blue,
                                                Colors.green,
                                                Colors.orange,
                                                Colors.redAccent
                                            ][index % 5];
                                         return Padding(
                                             padding: const EdgeInsets.symmetric(vertical: 4),
                                             child: Row(
                                                 children: [
                                                     Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
                                                     const SizedBox(width: 8),
                                                     Expanded(child: Text(entry.key, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500), overflow: TextOverflow.ellipsis)),
                                                 ],
                                             ),
                                         );
                                    }).toList(),
                                ),
                            ),
                        ],
                    ),
                ),
        ],
      ),
    );
  }


  Widget _buildActivityFeed() {
    final tasks = ref.watch(tasksProvider);
    final sessions = ref.watch(focusSessionsProvider);
    final habits = ref.watch(habitsProvider);

    // Aggregate events
    final events = <Map<String, dynamic>>[];

    // Completed Tasks
    for (final task in tasks) {
      if (task.isCompleted && task.completedAt != null) {
        events.add({
          'type': 'task',
          'title': task.title,
          'time': task.completedAt!,
          'icon': LucideIcons.checkCircle,
          'color': Colors.blue,
        });
      }
    }

    // Focus Sessions
    for (final session in sessions) {
      events.add({
        'type': 'session',
        'title': 'Focused on ${session.routineTitle}',
        'time': session.endTime,
        'icon': LucideIcons.zap,
        'color': Colors.purple,
      });
    }

    // Habit Completions (Check last 7 days for simplicity, or just all)
    // Habit model has `history` map: date(ms) -> value
    for (final habit in habits) {
       habit.history.forEach((dateKey, value) {
           // dateKey is usually start of day ms. We don't have exact time, so use the dateKey.
           // To make it appear strictly chronologically might be hard without exact time,
           // but we can assume end of day or just use the date.
           if (value > 0) {
               events.add({
                  'type': 'habit',
                  'title': 'Completed ${habit.title}',
                  'time': int.parse(dateKey), 
                  'icon': LucideIcons.repeat,
                  'color': Colors.orange,
               });
           }
       });
    }

    // Sort by time descending
    events.sort((a, b) => (b['time'] as int).compareTo(a['time'] as int));

    final recentEvents = events.take(10).toList();

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(32), border: Border.all(color: Colors.grey.shade200)),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
             const Row(
                children: [
                    Icon(LucideIcons.history, size: 20),
                    SizedBox(width: 8),
                    Text("Recent Activity", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                ]
            ),
            const SizedBox(height: 16),
            if (recentEvents.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Center(child: Text("No recent activity", style: TextStyle(color: Colors.grey))),
                )
            else
                ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: recentEvents.length,
                    itemBuilder: (context, index) {
                        final event = recentEvents[index];
                        final date = DateTime.fromMillisecondsSinceEpoch(event['time'] as int);
                        // Accessing time requires checking if it's a habit (which might be just date)
                        final isHabit = event['type'] == 'habit';
                        final timeStr = isHabit ? DateFormat('MMM d').format(date) : DateFormat('MMM d, h:mm a').format(date);

                        return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8.0),
                            child: Row(
                                children: [
                                    Container(
                                        padding: const EdgeInsets.all(8),
                                        decoration: BoxDecoration(
                                            color: (event['color'] as Color).withOpacity(0.1),
                                            borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Icon(event['icon'] as IconData, size: 16, color: event['color'] as Color),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                        child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                                Text(event['title'] as String, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                                Text(timeStr, style: const TextStyle(color: Colors.grey, fontSize: 12)),
                                            ],
                                        ),
                                    ),
                                ],
                            ),
                        );
                    },
                ),
        ],
      ),
    );
  }
}
