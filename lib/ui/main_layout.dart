import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import '../core/providers.dart';
import 'views/dashboard_view.dart';
import 'views/task_view.dart';
import 'views/routine_view.dart';
import 'views/routine_player_view.dart';
import 'views/habit_view.dart';
import 'views/journal_view.dart';
import 'views/project_view.dart';
import 'views/notes_view.dart';
import 'views/calendar_view.dart';
import 'views/settings_view.dart';

class MainLayout extends ConsumerWidget {
  const MainLayout({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentView = ref.watch(currentViewProvider);
    final isDesktop = MediaQuery.of(context).size.width >= 768; // Tailwind md breakpoint

    return Scaffold(
      backgroundColor: Colors.grey[50], // bg-gray-50
      body: Row(
        children: [
          if (isDesktop) _buildDesktopSidebar(context, ref, currentView),
          Expanded(
            child: Column(
              children: [
                Expanded(
                  child: _buildContent(currentView),
                ),
                if (!isDesktop) _buildMobileBottomNav(context, ref, currentView),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildContent(String view) {
    switch (view) {
      case 'dashboard':
        return const DashboardView();
      case 'tasks':
        return const TaskView();
      case 'routines':
        return const RoutineView();
      case 'routine-player':
        return const RoutinePlayerView();
      case 'habits':
        return const HabitView();
      case 'journal':
        return const JournalView();
      case 'projects':
        return const ProjectView();
      case 'notes':
        return const NotesView();
      case 'dump':
         // Dump maps to brain dump, recycling NotesView for now or separate DumpView
         // In React: components/BrainDumpModule.tsx
         // For now, let's use NotesView as placeholder or if I missed BrainDumpView creation
         return const NotesView();
      case 'calendar':
        return const CalendarView();
      case 'settings':
        return const SettingsView();
      default:
        return const DashboardView();
    }
  }

  Widget _buildDesktopSidebar(BuildContext context, WidgetRef ref, String currentView) {
    final navItems = [
      {'id': 'dashboard', 'label': 'Dashboard', 'icon': LucideIcons.layoutDashboard},
      {'id': 'dump', 'label': 'Brain Dump', 'icon': LucideIcons.brain},
      {'id': 'projects', 'label': 'Projects', 'icon': LucideIcons.briefcase},
      {'id': 'habits', 'label': 'Habits', 'icon': LucideIcons.checkCircle},
      {'id': 'calendar', 'label': 'Calendar', 'icon': LucideIcons.calendar},
      {'id': 'tasks', 'label': 'Tasks', 'icon': LucideIcons.listTodo},
      {'id': 'routines', 'label': 'Routines', 'icon': LucideIcons.playCircle},
      {'id': 'notes', 'label': 'Notes', 'icon': LucideIcons.stickyNote},
      {'id': 'journal', 'label': 'Journal', 'icon': LucideIcons.bookOpen},
      {'id': 'settings', 'label': 'Settings', 'icon': LucideIcons.settings},
    ];

    return Container(
      width: 256, // w-64
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(right: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Column(
        children: [
          // Logo Area
          Padding(
            padding: const EdgeInsets.all(24.0),
            child: Row(
              children: [
                Container(
                  width: 32, height: 32,
                  decoration: BoxDecoration(
                    color: Colors.black,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Center(child: Text("L", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold))),
                ),
                const SizedBox(width: 12),
                const Text("LOAH", style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.black87)),
              ],
            ),
          ),
          
          // Nav Items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: navItems.map((item) {
                final isSelected = currentView == item['id'];
                return Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Material(
                    color: isSelected ? Colors.grey[100] : Colors.transparent,
                    borderRadius: BorderRadius.circular(8),
                    child: InkWell(
                      onTap: () => ref.read(currentViewProvider.notifier).state = item['id'] as String,
                      borderRadius: BorderRadius.circular(8),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 16),
                        child: Row(
                          children: [
                            Icon(
                              item['icon'] as IconData,
                              size: 20,
                              color: isSelected ? Colors.black : Colors.grey[500],
                            ),
                            const SizedBox(width: 12),
                            Text(
                              item['label'] as String,
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                                color: isSelected ? Colors.black : Colors.grey[500],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
          
          // Footer
          Container(
             padding: const EdgeInsets.all(24),
             decoration: BoxDecoration(
                border: Border(top: BorderSide(color: Colors.grey.shade100)),
             ),
             child: Row(
               mainAxisAlignment: MainAxisAlignment.center,
               children: [Icon(LucideIcons.zoomIn, size: 16, color: Colors.grey), SizedBox(width:8), Text("100%", style: TextStyle(fontSize: 12, color: Colors.grey))],
             ),
          ),
        ],
      ),
    );
  }

  Widget _buildMobileBottomNav(BuildContext context, WidgetRef ref, String currentView) {
    final groups = [
      {'id': 'dash_group', 'views': ['dashboard'], 'icon': LucideIcons.layoutDashboard},
      {'id': 'capture_group', 'views': ['dump', 'trash'], 'icon': LucideIcons.brain},
      {'id': 'plan_group', 'views': ['calendar', 'tasks', 'projects'], 'icon': LucideIcons.calendar},
      {'id': 'habit_group', 'views': ['habits', 'routines'], 'icon': LucideIcons.checkCircle},
      {'id': 'record_group', 'views': ['notes', 'journal'], 'icon': LucideIcons.stickyNote},
    ];

    void handleNavTap(List<String> views) {
       if (views.contains(currentView)) {
         final index = views.indexOf(currentView);
         final nextIndex = (index + 1) % views.length;
         ref.read(currentViewProvider.notifier).state = views[nextIndex];
       } else {
         ref.read(currentViewProvider.notifier).state = views[0];
       }
    }
    
    IconData getGroupIcon(Map<String, dynamic> group) {
       final views = group['views'] as List<String>;
       if (views.contains(currentView)) {
         switch (currentView) {
           case 'dashboard': return LucideIcons.layoutDashboard;
           case 'dump': return LucideIcons.brain;
           case 'trash': return LucideIcons.trash2;
           case 'calendar': return LucideIcons.calendar;
           case 'tasks': return LucideIcons.listTodo;
           case 'projects': return LucideIcons.briefcase;
           case 'habits': return LucideIcons.checkCircle;
           case 'routines': return LucideIcons.playCircle;
           case 'notes': return LucideIcons.stickyNote;
           case 'journal': return LucideIcons.bookOpen;
           default: return group['icon'] as IconData;
         }
       }
       return group['icon'] as IconData;
    }

    return Container(
      height: 64,
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: groups.map((group) {
           final views = group['views'] as List<String>;
           final isActive = views.contains(currentView);
           final icon = getGroupIcon(group);

           return InkWell(
             onTap: () => handleNavTap(views),
             child: SizedBox(
               width: 64, height: 64,
               child: Center(
                 child: Icon(
                   icon,
                   size: 24,
                   color: isActive ? Colors.black : Colors.grey[400],
                 ),
               ),
             ),
           );
        }).toList(),
      ),
    );
  }
}
