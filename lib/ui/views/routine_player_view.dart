import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:audioplayers/audioplayers.dart';
import '../../core/models/models.dart';

import 'package:uuid/uuid.dart';
import '../../core/models/secondary_models.dart';
import '../../core/providers.dart'; // Import providers

// --- State Management for the active session ---

class RoutinePlayerState {
  final Routine routine;
  final int currentStepIndex;
  final int timeElapsedInStep;
  final bool isPlaying;
  final bool isCompleted;
  final int startTime; // Added

  RoutinePlayerState({
    required this.routine,
    this.currentStepIndex = 0,
    this.timeElapsedInStep = 0,
    this.isPlaying = false,
    this.isCompleted = false,
    required this.startTime,
  });

  RoutinePlayerState copyWith({
    Routine? routine,
    int? currentStepIndex,
    int? timeElapsedInStep,
    bool? isPlaying,
    bool? isCompleted,
    int? startTime,
  }) {
    return RoutinePlayerState(
      routine: routine ?? this.routine,
      currentStepIndex: currentStepIndex ?? this.currentStepIndex,
      timeElapsedInStep: timeElapsedInStep ?? this.timeElapsedInStep,
      isPlaying: isPlaying ?? this.isPlaying,
      isCompleted: isCompleted ?? this.isCompleted,
      startTime: startTime ?? this.startTime,
    );
  }
}

class RoutinePlayerNotifier extends StateNotifier<RoutinePlayerState?> {
  Timer? _timer;
  final AudioPlayer _audioPlayer = AudioPlayer();
  final Ref ref;

  RoutinePlayerNotifier(this.ref) : super(null);

  void startRoutine(Routine routine) {
    state = RoutinePlayerState(
        routine: routine,
        isPlaying: true,
        startTime: DateTime.now().millisecondsSinceEpoch,
    );
    _startTimer();
    _playSound('start');
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (state == null || !state!.isPlaying || state!.isCompleted) {
         timer.cancel();
         return;
      }

      final currentStep = state!.routine.steps[state!.currentStepIndex];
      if (state!.currentStepIndex >= state!.routine.steps.length) return;
      
      final newElapsed = state!.timeElapsedInStep + 1;

      if (newElapsed >= currentStep.durationSeconds) {
        // Step Complete
        _nextStep();
      } else {
        state = state!.copyWith(timeElapsedInStep: newElapsed);
      }
    });
  }

  void _nextStep() {
    if (state == null) return;
    
    final nextIndex = state!.currentStepIndex + 1;
    if (nextIndex < state!.routine.steps.length) {
       _playSound('step_complete');
       state = state!.copyWith(
         currentStepIndex: nextIndex,
         timeElapsedInStep: 0,
       );
    } else {
      // Routine Complete
      _playSound('routine_complete');
      _recordSession();
      state = state!.copyWith(isCompleted: true, isPlaying: false);
      _timer?.cancel();
    }
  }

  void _recordSession() {
      if (state == null) return;
      final endTime = DateTime.now().millisecondsSinceEpoch;
      final duration = (endTime - state!.startTime) ~/ 1000;
      
      final session = FocusSession(
          id: const Uuid().v4(),
          startTime: state!.startTime,
          endTime: endTime,
          durationSeconds: duration,
          routineId: state!.routine.id,
          routineTitle: state!.routine.title,
          completedSteps: state!.routine.steps.length,
          totalSteps: state!.routine.steps.length,
      );
      
      ref.read(focusSessionsProvider.notifier).addSession(session);
  }

  void togglePlayPause() {
    if (state == null) return;
    if (state!.isPlaying) {
      state = state!.copyWith(isPlaying: false);
      _timer?.cancel();
    } else {
      state = state!.copyWith(isPlaying: true);
      _startTimer();
    }
  }

  void skipStep() {
      _nextStep();
  }

  void stop() {
    _timer?.cancel();
    state = null;
  }

  Future<void> _playSound(String type) async {
    // Implement actual sound playing logic here
    // await _audioPlayer.play(AssetSource('sounds/$type.mp3'));
    print("Playing sound: $type");
  }
  
  @override
  void dispose() {
    _timer?.cancel();
    _audioPlayer.dispose();
    super.dispose();
  }
}

final routinePlayerProvider = StateNotifierProvider<RoutinePlayerNotifier, RoutinePlayerState?>((ref) {
  return RoutinePlayerNotifier(ref);
});

// --- UI ---

class RoutinePlayerView extends ConsumerWidget {
  const RoutinePlayerView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final playerState = ref.watch(routinePlayerProvider);

    if (playerState == null) {
      return const Center(child: Text("No active routine"));
    }

    if (playerState.isCompleted) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.check_circle, size: 80, color: Colors.green),
              const SizedBox(height: 20),
              Text("Routine Complete!", style: Theme.of(context).textTheme.headlineMedium),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  ref.read(routinePlayerProvider.notifier).stop();
                  Navigator.pop(context);
                },
                child: const Text("Close"),
              ),
            ],
          ),
        ),
      );
    }

    final currentStep = playerState.routine.steps[playerState.currentStepIndex];
    final remainingSeconds = currentStep.durationSeconds - playerState.timeElapsedInStep;

    return Scaffold(
      appBar: AppBar(
        title: Text(playerState.routine.title),
        actions: [
          IconButton(
            icon: const Icon(Icons.close),
            onPressed: () {
               ref.read(routinePlayerProvider.notifier).stop();
               Navigator.pop(context);
            },
          )
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
             Text(
              "Step ${playerState.currentStepIndex + 1} of ${playerState.routine.steps.length}",
              style: Theme.of(context).textTheme.titleSmall,
            ),
            const SizedBox(height: 20),
            Text(
              currentStep.title,
              style: Theme.of(context).textTheme.headlineMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 40),
            Stack(
              alignment: Alignment.center,
              children: [
                SizedBox(
                  width: 200,
                  height: 200,
                  child: CircularProgressIndicator(
                    value: remainingSeconds / currentStep.durationSeconds,
                    strokeWidth: 12,
                    backgroundColor: Colors.grey.shade200,
                  ),
                ),
                Text(
                  _formatDuration(remainingSeconds),
                  style: Theme.of(context).textTheme.displayMedium,
                ),
              ],
            ),
            const SizedBox(height: 40),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                FloatingActionButton(
                  onPressed: () => ref.read(routinePlayerProvider.notifier).togglePlayPause(),
                  child: Icon(playerState.isPlaying ? Icons.pause : Icons.play_arrow),
                ),
                const SizedBox(width: 20),
                IconButton(
                  icon: const Icon(Icons.skip_next, size: 40),
                  onPressed: () => ref.read(routinePlayerProvider.notifier).skipStep(),
                ),
              ],
            ),
             const SizedBox(height: 20),
             // Next Step Preview
             if (playerState.currentStepIndex + 1 < playerState.routine.steps.length)
               Text(
                 "Next: ${playerState.routine.steps[playerState.currentStepIndex + 1].title}",
                 style: const TextStyle(color: Colors.grey),
               ),
          ],
        ),
      ),
    );
  }

  String _formatDuration(int seconds) {
    final m = seconds ~/ 60;
    final s = seconds % 60;
    return '${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
  }
}
