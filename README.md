# Habit Tracker Flutter

A complete Flutter migration of the React Habit Tracker application.

## Features Implemented

- **Dashboard**: Summary of tasks, habits, and routines. Quick actions.
- **Tasks**: Create, read, update, delete tasks. Priority and formatting.
- **Routines**: View routines and play them with a timer (Routine Player).
- **Habits**: Track habits, streaks, and completion history.
- **Journal**: Create journal entries with mood tracking.
- **Projects**: Manage projects with deadlines and status.
- **Notes**: Capture thoughts and brain dumps.
- **Calendar**: Visual schedule of tasks and routines.
- **Settings**: App preferences structure.

## Architecture

- **State Management**: [Riverpod](https://riverpod.dev) (v2) for reactive state and dependency injection.
- **Persistence**: `shared_preferences` for local data storage (JSON serialization).
- **Models**: Unified data models mirroring the original TypeScript definitions.
- **UI**: Material 3 Design with custom widgets and adaptive navigation.

## Project Structure

```
lib/
├── core/
│   ├── models/          # Data classes (Task, Routine, Habit, etc.)
│   ├── services/        # StorageService (SharedPreferences)
│   └── providers.dart   # Riverpod providers
├── ui/
│   ├── views/           # Full-screen pages (Dashboard, TaskView, etc.)
│   ├── widgets/         # Reusable widgets (TaskCard, RoutineCard, etc.)
│   ├── theme/           # Theme definitions
│   └── main_layout.dart # Navigation shell
└── main.dart            # Entry point
```

## Setup & Running

1.  **Install Flutter**: Ensure you have the latest Flutter SDK installed.
2.  **Get Dependencies**:
    ```bash
    flutter pub get
    ```
3.  **Run the App**:
    ```bash
    flutter run
    ```

## Notes for Developers

-   **Recurrence Logic**: The data models `RecurrenceConfig` are in place. The logic to automatically generate future tasks needs to be ported to `TasksNotifier`.
-   **Audio**: `audioplayers` is included but sound files need to be added to `assets/sounds/` and linked in `pubspec.yaml` for tight integration.
-   **Notifications**: `flutter_local_notifications` dep is added; initialization logic should be added to `main.dart` for reminders.
