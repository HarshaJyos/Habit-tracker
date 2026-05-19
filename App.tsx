import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { doc, setDoc, onSnapshot, writeBatch, deleteDoc, collection, getDocs } from "firebase/firestore";
import { auth, db, googleProvider } from "./config/firebase";
import { signOut, deleteUser, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useAuth } from "./hooks/useAuth";
import { useFirestoreCollection } from "./hooks/useFirestoreCollection";
import { useToast } from "./hooks/useToast";
import { useDriveAutoSync } from "./hooks/useDriveAutoSync";

// Custom UI and gates
import { AuthPage } from "./components/auth/AuthPage";
import { OnboardingFlow } from "./components/onboarding/OnboardingFlow";
import { AccountSettings } from "./components/ui/AccountSettings";
import { ConfirmModal } from "./components/ui/ConfirmModal";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { SyncIndicator } from "./components/ui/SyncIndicator";

// Views
import { Layout } from "./components/Layout";
import { Dashboard } from "./components/Dashboard";
import { TaskModule } from "./components/TaskModule";
import { RoutineModule } from "./components/RoutineModule";
import { JournalModule } from "./components/JournalModule";
import { RoutinePlayer, MiniPlayer } from "./components/RoutinePlayer";
import { CalendarModule } from "./components/CalendarModule";
import { NotesModule } from "./components/NotesModule";
import { RestoreModule } from "./components/RestoreModule";
import { BrainDumpModule } from "./components/BrainDumpModule";
import { ProjectModule } from "./components/ProjectModule";
import { HabitModule } from "./components/HabitModule";
import { ActivityModule } from "./components/ActivityModule";
import { Home } from "./components/Home";

import {
  Task,
  Routine,
  RoutineStep,
  JournalEntry,
  ViewState,
  Note,
  FocusSession,
  Dump,
  Project,
  Habit,
  PausedRoutine,
  StepLog,
  Reminder,
} from "./types";
import { playSound } from "./utils/sounds";
import { sanitize } from "./utils/sanitize";

const STORAGE_KEYS = {
  TASKS: "lifeflow_tasks",
  ROUTINES: "lifeflow_routines",
  JOURNAL: "lifeflow_journal",
  NOTES: "lifeflow_notes",
  SESSIONS: "lifeflow_sessions",
  DUMPS: "lifeflow_dumps",
  PROJECTS: "lifeflow_projects",
  HABITS: "lifeflow_habits",
  PAUSED: "lifeflow_paused_routines",
  UI_SCALE: "lifeflow_ui_scale",
  CURRENT_VIEW: "lifeflow_current_view",
};

const INITIAL_ROUTINES: Routine[] = [
  {
    id: "r1",
    title: "Morning Protocol",
    color: "bg-[#5FA8A3]",
    type: "repeatable",
    createdAt: Date.now(),
    steps: [
      { id: "s1", title: "Drink Water", durationSeconds: 60 },
      { id: "s2", title: "Deep Breathing", durationSeconds: 300 },
      { id: "s3", title: "Review tasks", durationSeconds: 180 },
    ],
  },
];

// Web Worker Code
const TIMER_WORKER_CODE = `
let timerId = null;

self.onmessage = (e) => {
  if (e.data === 'start') {
    if (!timerId) {
      timerId = setInterval(() => {
        postMessage('tick');
      }, 1000);
    }
  } else if (e.data === 'stop') {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }
};
`;

const loadState = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (e) {
    console.error(`Error loading ${key}`, e);
    return fallback;
  }
};

const App: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => localStorage.getItem('loah_guest_mode') === 'true');

  const [currentView, setCurrentView] = useState<ViewState>(() =>
    loadState(STORAGE_KEYS.CURRENT_VIEW, "home")
  );

  // Firestore collections syncing
  const { data: dbTasks = [], add: addTask, update: updateTask, remove: removeTask, syncing: tasksSyncing } = useFirestoreCollection<Task>(user?.uid || null, 'tasks');
  const { data: dbRoutines = [], add: addRoutine, update: updateRoutine, remove: removeRoutine, syncing: routinesSyncing } = useFirestoreCollection<Routine>(user?.uid || null, 'routines');
  const { data: dbJournal = [], add: addJournal, update: updateJournal, remove: removeJournal, syncing: journalSyncing } = useFirestoreCollection<JournalEntry>(user?.uid || null, 'journal');
  const { data: dbNotes = [], add: addNote, update: updateNote, remove: removeNote, syncing: notesSyncing } = useFirestoreCollection<Note>(user?.uid || null, 'notes');
  const { data: dbDumps = [], add: addDump, update: updateDump, remove: removeDump, syncing: dumpsSyncing } = useFirestoreCollection<Dump>(user?.uid || null, 'dumps');
  const { data: dbProjects = [], add: addProject, update: updateProject, remove: removeProject, syncing: projectsSyncing } = useFirestoreCollection<Project>(user?.uid || null, 'projects');
  const { data: dbHabits = [], add: addHabit, update: updateHabit, remove: removeHabit, syncing: habitsSyncing } = useFirestoreCollection<Habit>(user?.uid || null, 'habits');
  const { data: dbSessions = [], add: addSession, update: updateSession, remove: removeSession, syncing: sessionsSyncing } = useFirestoreCollection<FocusSession>(user?.uid || null, 'sessions');
  const { data: dbPaused = [], add: addPaused, update: updatePaused, remove: removePaused, syncing: pausedSyncing } = useFirestoreCollection<PausedRoutine>(user?.uid || null, 'pausedRoutines');

  // Unified lists mapped from DB or fallback arrays
  const tasks = useMemo(() => dbTasks.slice().sort((a, b) => b.createdAt - a.createdAt), [dbTasks]);
  const routines = useMemo(() => dbRoutines.length > 0 ? dbRoutines : INITIAL_ROUTINES, [dbRoutines]);
  const journalEntries = useMemo(() => dbJournal.slice().sort((a, b) => b.createdAt - a.createdAt), [dbJournal]);
  const notes = useMemo(() => dbNotes.slice().sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)), [dbNotes]);
  const dumps = useMemo(() => dbDumps.slice().sort((a, b) => b.createdAt - a.createdAt), [dbDumps]);
  const projects = useMemo(() => dbProjects.slice().sort((a, b) => b.createdAt - a.createdAt), [dbProjects]);
  const habits = useMemo(() => dbHabits.slice().sort((a, b) => b.createdAt - a.createdAt), [dbHabits]);
  const focusSessions = useMemo(() => dbSessions.slice().sort((a, b) => b.startTime - a.startTime), [dbSessions]);
  const pausedRoutines = useMemo(() => dbPaused.slice().sort((a, b) => b.pausedAt - a.pausedAt), [dbPaused]);

  // Combined syncing status
  const isAnySyncing = tasksSyncing || routinesSyncing || journalSyncing || notesSyncing || dumpsSyncing || projectsSyncing || habitsSyncing || sessionsSyncing || pausedSyncing;

  // Profile doc management
  const [profile, setProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Initialize Debounced Google Drive Sync Engine
  const { executeSync, syncInProgress } = useDriveAutoSync(user, isAnySyncing, [
    tasks, routines, journalEntries, notes, dumps, projects, habits, focusSessions, pausedRoutines
  ]);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    const docRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(docRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setProfile(data);
          localStorage.setItem(`loah_profile_${user.uid}`, JSON.stringify(data));
        } else {
          const initialProfile = {
            displayName: user.displayName || 'ADHD User',
            migrated: false,
            onboardingComplete: false,
            adhdProfile: [],
            createdAt: Date.now()
          };
          setDoc(docRef, initialProfile).catch(err => {
            console.warn("Failed to write initial profile to cloud, using local fallback:", err);
          });
          setProfile(initialProfile);
          localStorage.setItem(`loah_profile_${user.uid}`, JSON.stringify(initialProfile));
        }
        setProfileLoading(false);
      },
      (error) => {
        console.error("Firestore user profile snapshot failed, falling back to local storage:", error);
        const localProfile = loadState(`loah_profile_${user.uid}`, {
          displayName: user.displayName || 'ADHD User',
          migrated: false,
          onboardingComplete: false,
          adhdProfile: [],
          createdAt: Date.now()
        });
        setProfile(localProfile);
        setProfileLoading(false);
      }
    );
    return unsub;
  }, [user]);

  // Local storage migration checker
  const [migrationModalOpen, setMigrationModalOpen] = useState(false);
  
  useEffect(() => {
    if (user && profile && !profile.migrated) {
      // Check if any legacy localStorage key holds data
      const keys = [
        STORAGE_KEYS.TASKS,
        STORAGE_KEYS.ROUTINES,
        STORAGE_KEYS.JOURNAL,
        STORAGE_KEYS.NOTES,
        STORAGE_KEYS.DUMPS,
        STORAGE_KEYS.PROJECTS,
        STORAGE_KEYS.HABITS
      ];
      const hasLegacyData = keys.some(k => {
        try {
          const saved = localStorage.getItem(k);
          return saved && JSON.parse(saved).length > 0;
        } catch {
          return false;
        }
      });

      if (hasLegacyData) {
        setMigrationModalOpen(true);
      } else {
        // If no legacy data found, mark as migrated immediately
        setDoc(doc(db, 'users', user.uid), { migrated: true }, { merge: true });
      }
    }
  }, [user, profile]);

  const handleMigrateData = async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);

      // Tasks
      const localTasks = loadState<Task[]>(STORAGE_KEYS.TASKS, []);
      localTasks.forEach(t => {
        const ref = doc(db, 'users', user.uid, 'tasks', t.id);
        batch.set(ref, sanitize({ ...t, userId: user.uid, createdAt: t.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Routines
      const localRoutines = loadState<Routine[]>(STORAGE_KEYS.ROUTINES, []);
      localRoutines.forEach(r => {
        const ref = doc(db, 'users', user.uid, 'routines', r.id);
        batch.set(ref, sanitize({ ...r, userId: user.uid, createdAt: r.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Journal
      const localJournal = loadState<JournalEntry[]>(STORAGE_KEYS.JOURNAL, []);
      localJournal.forEach(j => {
        const ref = doc(db, 'users', user.uid, 'journal', j.id);
        batch.set(ref, sanitize({ ...j, userId: user.uid, createdAt: j.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Notes
      const localNotes = loadState<Note[]>(STORAGE_KEYS.NOTES, []);
      localNotes.forEach(n => {
        const ref = doc(db, 'users', user.uid, 'notes', n.id);
        batch.set(ref, sanitize({ ...n, userId: user.uid, createdAt: n.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Dumps
      const localDumps = loadState<Dump[]>(STORAGE_KEYS.DUMPS, []);
      localDumps.forEach(d => {
        const ref = doc(db, 'users', user.uid, 'dumps', d.id);
        batch.set(ref, sanitize({ ...d, userId: user.uid, createdAt: d.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Projects
      const localProjects = loadState<Project[]>(STORAGE_KEYS.PROJECTS, []);
      localProjects.forEach(p => {
        const ref = doc(db, 'users', user.uid, 'projects', p.id);
        batch.set(ref, sanitize({ ...p, userId: user.uid, createdAt: p.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      // Habits
      const localHabits = loadState<Habit[]>(STORAGE_KEYS.HABITS, []);
      localHabits.forEach(h => {
        const ref = doc(db, 'users', user.uid, 'habits', h.id);
        batch.set(ref, sanitize({ ...h, userId: user.uid, createdAt: h.createdAt || Date.now(), updatedAt: Date.now(), version: 1 }));
      });

      await batch.commit();
      toast.success('Successfully migrated your legacy data!');
      
      // Clear legacy storage items on successful cloud commit
      Object.values(STORAGE_KEYS).forEach(key => {
        if (key !== STORAGE_KEYS.CURRENT_VIEW && key !== STORAGE_KEYS.UI_SCALE) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      console.warn('Failed to migrate data to cloud, keeping data locally:', err);
      toast.success('Data preserved locally.');
    } finally {
      try {
        await setDoc(doc(db, 'users', user.uid), { migrated: true }, { merge: true });
      } catch (err) {
        console.warn('Failed to update migration status in cloud, updating locally.', err);
        const localKey = `loah_profile_${user.uid}`;
        const existing = loadState(localKey, { migrated: false });
        const merged = { ...existing, migrated: true };
        localStorage.setItem(localKey, JSON.stringify(merged));
        setProfile(merged);
      }
      setMigrationModalOpen(false);
    }
  };

  const handleStartFresh = async () => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), { migrated: true }, { merge: true });
    } catch (e) {
      console.warn("Failed to update cloud migration status, proceeding locally:", e);
      const localKey = `loah_profile_${user.uid}`;
      const existing = loadState(localKey, { migrated: false });
      const merged = { ...existing, migrated: true };
      localStorage.setItem(localKey, JSON.stringify(merged));
      setProfile(merged);
    }
    
    setMigrationModalOpen(false);
    // Clear localStorage
    Object.values(STORAGE_KEYS).forEach(key => {
      if (key !== STORAGE_KEYS.CURRENT_VIEW && key !== STORAGE_KEYS.UI_SCALE) {
        localStorage.removeItem(key);
      }
    });
    toast.info('Starting fresh on your secure account.');
  };

  // Onboarding Complete Handler
  const handleOnboardingComplete = async (adhdProfile: string[], firstRoutine: Routine | null, firstDump: string | null) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);

      // Save routine
      if (firstRoutine) {
        const routineRef = doc(db, 'users', user.uid, 'routines', firstRoutine.id);
        batch.set(routineRef, sanitize({ ...firstRoutine, userId: user.uid, createdAt: Date.now(), updatedAt: Date.now(), version: 1 }));
      }

      // Save dump
      if (firstDump) {
        const dumpId = 'dump-onboarding-' + Date.now();
        const dumpRef = doc(db, 'users', user.uid, 'dumps', dumpId);
        batch.set(dumpRef, sanitize({
          id: dumpId,
          title: 'Onboarding Minddump',
          description: firstDump,
          createdAt: Date.now(),
          userId: user.uid,
          updatedAt: Date.now(),
          version: 1
        }));
      }

      // Update Profile Doc
      const profileRef = doc(db, 'users', user.uid);
      batch.set(profileRef, {
        onboardingComplete: true,
        adhdProfile,
        updatedAt: Date.now()
      }, { merge: true });

      await batch.commit();
      toast.success('Your systems are fully ready!');
    } catch (err) {
      console.warn("Failed cloud onboarding commit, performing secure local onboarding completion:", err);
      // Local fallbacks
      if (firstRoutine) addRoutine(firstRoutine);
      if (firstDump) {
        addDump({
          id: 'dump-onboarding-' + Date.now(),
          title: 'Onboarding Minddump',
          description: firstDump,
          createdAt: Date.now(),
          userId: user.uid,
          updatedAt: Date.now(),
          version: 1
        });
      }
      
      const localKey = `loah_profile_${user.uid}`;
      const localProfile = {
        displayName: user.displayName || 'ADHD User',
        migrated: false,
        onboardingComplete: true,
        adhdProfile,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      localStorage.setItem(localKey, JSON.stringify(localProfile));
      setProfile(localProfile);
      toast.success('Your systems are fully ready locally!');
    }
  };

  // Keyboard Quick Capture Shortcut (Ctrl/Cmd + Shift + D)
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setTriggerDumpModal(true);
        setCurrentView("dump");
        toast.info('Autofocused Brain Dump panel.');
      }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, []);

  // Settings & Confirm modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
    onCancel: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    onCancel: () => {}
  });

  const customConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    variant: 'danger' | 'warning' | 'info' = 'danger',
    confirmLabel: string = 'Confirm',
    cancelLabel: string = 'Cancel'
  ) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmLabel,
      cancelLabel,
      variant,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
      onCancel: () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Profile Update
  const handleUpdateProfile = async (updates: any) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), updates, { merge: true });
      toast.success('Settings saved successfully!');
    } catch (e) {
      console.warn("Failed to write profile update to cloud, updating local storage:", e);
      const localKey = `loah_profile_${user.uid}`;
      const existing = loadState(localKey, {
        displayName: user.displayName || 'ADHD User',
        migrated: false,
        onboardingComplete: false,
        adhdProfile: [],
        createdAt: Date.now()
      });
      const merged = { ...existing, ...updates };
      localStorage.setItem(localKey, JSON.stringify(merged));
      setProfile(merged);
      toast.success('Settings saved locally.');
    }
  };

  // Account Purge / Data Exporter
  const handleExportData = () => {
    const backup = {
      tasks,
      routines,
      journalEntries,
      notes,
      focusSessions,
      dumps,
      projects,
      habits,
      pausedRoutines,
      exportedAt: new Date().toISOString(),
      appVersion: '2.0',
      userId: null // Strip userId for security and clean import
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `loah_backup_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Export finished successfully.');
  };

  const handleManualDriveSync = async () => {
    const token = localStorage.getItem('google_drive_access_token');
    if (!token) {
      toast.error('Google Drive session not authorized or expired. Please sign out and sign in again.');
      return;
    }
    if (!syncInProgress) {
      await executeSync();
    } else {
      toast.info('Drive sync is already in progress.');
    }
  };

  const handleConnectDrive = async () => {
    try {
      toast.info('Opening Google authorization...');
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        localStorage.setItem('google_drive_access_token', token);
        localStorage.setItem('google_drive_token_timestamp', Date.now().toString());
        toast.success('Google Drive authorized and connected!');
        
        if (!syncInProgress) {
          try {
            toast.info('Starting initial Google Drive sync...');
            await executeSync(true);
            setTimeout(() => {
              window.location.reload();
            }, 800);
          } catch (e: any) {
            console.error('Drive Sync Error', e);
          }
        }
      } else {
        toast.error('Failed to retrieve access token. Make sure to allow Google Drive access.');
      }
    } catch (e: any) {
      console.error(e);
      toast.error('Authorization failed: ' + (e.message || e));
    }
  };

  const handleSignOut = async () => {
    const token = localStorage.getItem('google_drive_access_token');
    if (token && !isGuestMode && !syncInProgress) {
      toast.info('Saving final backup to Google Drive...', { id: 'signout-sync' });
      try {
        await executeSync(true);
      } catch (e) {
        console.warn('Final Drive sync failed during sign out:', e);
      }
    }

    await signOut(auth);
    localStorage.removeItem('google_drive_access_token');
    localStorage.removeItem('google_drive_token_timestamp');
    localStorage.removeItem('loah_guest_mode');
    setIsGuestMode(false);
    setCurrentView("home");
    toast.success('Successfully signed out.');
  };

  const handleDeleteAccount = () => {
    customConfirm(
      'Permanently Delete Account?',
      'WARNING: This will permanently delete your authentication details AND completely erase all stored metrics, journals, tasks, and routines from our cloud databases. This action is 100% irreversible.',
      async () => {
        if (!user) return;
        try {
          const collections = ['tasks', 'routines', 'journal', 'notes', 'dumps', 'projects', 'habits', 'sessions', 'pausedRoutines'];
          for (const col of collections) {
            const querySnapshot = await getDocs(collection(db, 'users', user.uid, col));
            for (const docSnap of querySnapshot.docs) {
              await deleteDoc(doc(db, 'users', user.uid, col, docSnap.id));
            }
          }
          await deleteDoc(doc(db, 'users', user.uid));
          await deleteUser(user);
          localStorage.removeItem('google_drive_access_token');
          localStorage.removeItem('google_drive_token_timestamp');
          // Purge local storage fallback data
          for (const col of collections) {
            localStorage.removeItem(`lifeflow_${col}`);
          }
          toast.success('Your profile details and credentials have been securely wiped.');
        } catch (err) {
          console.error(err);
          toast.error('Purple purge failed. Sign out and sign in again to clear securely.');
        }
      },
      'danger',
      'Wipe My Data Forever'
    );
  };

  // UI Scale State
  const [uiScale, setUiScale] = useState<number>(() =>
    loadState(STORAGE_KEYS.UI_SCALE, 1)
  );

  const [triggerTaskModal, setTriggerTaskModal] = useState(false);
  const [triggerDumpModal, setTriggerDumpModal] = useState(false);
  const [triggerJournalModal, setTriggerJournalModal] = useState(false);

  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);
  const [playerState, setPlayerState] = useState({
    steps: [] as RoutineStep[],
    currentStepIndex: 0,
    timeElapsedInStep: 0,
    stepLogs: [] as StepLog[],
    isPlaying: false,
    isMinimized: false,
  });

  const [journalPrompt, setJournalPrompt] = useState<string>("");
  const [convertingDump, setConvertingDump] = useState<Dump | null>(null);

  // Web Worker Ref
  const timerWorkerRef = useRef<Worker | null>(null);

  // Persistence scale
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.UI_SCALE, JSON.stringify(uiScale));
  }, [uiScale]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_VIEW, JSON.stringify(currentView));
  }, [currentView]);

  useEffect(() => {
    if (user && profile && profile.onboardingComplete) {
      if (currentView === "home" || currentView === "auth") {
        setCurrentView("dashboard");
      }
    }
  }, [user, profile, currentView]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (activeRoutine) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [activeRoutine]);

  // Timer Worker
  useEffect(() => {
    if (typeof Worker !== "undefined") {
      try {
        const blob = new Blob([TIMER_WORKER_CODE], {
          type: "application/javascript",
        });
        const workerUrl = URL.createObjectURL(blob);

        timerWorkerRef.current = new Worker(workerUrl);

        timerWorkerRef.current.onmessage = (e) => {
          if (e.data === "tick") {
            setPlayerState((prev) => {
              if (!prev.isPlaying) return prev;
              return { ...prev, timeElapsedInStep: prev.timeElapsedInStep + 1 };
            });
          }
        };

        return () => {
          timerWorkerRef.current?.terminate();
          URL.revokeObjectURL(workerUrl);
        };
      } catch (e) {
        console.error("Failed to create worker:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (activeRoutine && playerState.isPlaying) {
      timerWorkerRef.current?.postMessage("start");
    } else {
      timerWorkerRef.current?.postMessage("stop");
    }
  }, [activeRoutine, playerState.isPlaying]);

  // Reminder System (Local fallback checks)
  useEffect(() => {
    const checkReminders = () => {
      const now = Date.now();
      const checkItemReminders = (
        id: string,
        title: string,
        startTime: number,
        reminders?: Reminder[]
      ) => {
        if (reminders) {
          reminders.forEach((r) => {
            const reminderTime = startTime - r.timeOffset * 60000;
            const rDiffMs = reminderTime - now;
            if (rDiffMs <= 0 && rDiffMs > -60000) {
              playSound("REMINDER");
              if (Notification.permission === "granted") {
                new Notification(`Reminder: ${title}`, {
                  body: r.timeOffset === 0 ? "Starting now!" : `Starting in ${r.timeOffset} minutes.`,
                });
              } else if (Notification.permission !== "denied") {
                Notification.requestPermission();
              }
            }
          });
        }
      };

      tasks
        .filter((t) => !t.isCompleted && !t.deletedAt && t.startTime)
        .forEach((t) => checkItemReminders(t.id, t.title, t.startTime!, t.reminders));
      routines
        .filter((r) => !r.completedAt && !r.deletedAt && r.startTime)
        .forEach((r) => checkItemReminders(r.id, r.title, r.startTime!, r.reminders));
      projects
        .filter((p) => p.status === "active" && !p.deletedAt)
        .forEach((p) => checkItemReminders(p.id, p.title, p.dueDate, p.reminders));
    };

    const reminderInterval = setInterval(checkReminders, 60000);
    return () => clearInterval(reminderInterval);
  }, [tasks, routines, projects]);

  // Recurrence Generator
  const generateRecurringTasks = (baseTask: Task): Task[] => {
    if (!baseTask.recurrence || !baseTask.startTime) return [baseTask];

    const config = baseTask.recurrence;
    const generatedTasks: Task[] = [baseTask];
    const seriesId = baseTask.seriesId || Date.now().toString();

    if (!baseTask.seriesId) baseTask.seriesId = seriesId;

    let lastDate = new Date(baseTask.startTime);

    for (let i = 1; i < config.instancesToGenerate; i++) {
      const nextDate = new Date(lastDate);

      if (config.type === "daily") {
        nextDate.setDate(nextDate.getDate() + config.interval);
      } else if (config.type === "weekly") {
        nextDate.setDate(nextDate.getDate() + 7 * config.interval);
      } else if (config.type === "monthly") {
        nextDate.setMonth(nextDate.getMonth() + config.interval);
      } else if (config.type === "specific_days" && config.daysOfWeek) {
        let found = false;
        for (let d = 1; d <= 365; d++) {
          nextDate.setDate(nextDate.getDate() + 1);
          if (config.daysOfWeek.includes(nextDate.getDay())) {
            found = true;
            break;
          }
        }
        if (!found) break;
      }

      const newId = `${seriesId}-${i}-${Date.now()}`;
      const newTask: Task = {
        ...baseTask,
        id: newId,
        startTime: nextDate.getTime(),
        isCompleted: false,
        seriesId: seriesId,
        recurrence: { ...config, instancesToGenerate: 0 },
      };
      generatedTasks.push(newTask);
      lastDate = nextDate;
    }
    return generatedTasks;
  };

  const calculateHabitStreak = (
    habit: Habit,
    historyOverride?: Record<string, number>
  ): number => {
    const history = historyOverride || habit.history;
    const { frequency, goal, type, skippedDays = [] } = habit;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const getVal = (d: Date) => {
      const dateStr = d.toISOString().split("T")[0];
      if (skippedDays.includes(dateStr)) return -1; // Skip value
      return history[dateStr] || 0;
    };
    const isCompleted = (val: number) => {
      if (val === -1) return true; // Missed day recovered behaves as completed for streak
      if (type === "elastic") return val >= 1;
      return val >= goal.target;
    };

    const todayVal = getVal(today);
    const yesterdayVal = getVal(yesterday);
    let streak = 0;
    let checkDate: Date;

    if (isCompleted(todayVal)) {
      streak = 1;
      checkDate = yesterday;
    } else if (isCompleted(yesterdayVal)) {
      streak = 1;
      checkDate = new Date(yesterday);
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      return 0;
    }

    for (let i = 0; i < 365; i++) {
      const val = getVal(checkDate);
      let isScheduled = true;
      if (frequency.type === "specific_days" && frequency.daysOfWeek) {
        if (!frequency.daysOfWeek.includes(checkDate.getDay())) {
          isScheduled = false;
        }
      }
      if (val === -1) {
        checkDate.setDate(checkDate.getDate() - 1);
        continue;
      }
      if (isScheduled) {
        if (isCompleted(val)) {
          streak++;
        } else {
          break;
        }
      }
      checkDate.setDate(checkDate.getDate() - 1);
    }
    return streak;
  };

  const handleQuickAction = (type: "task" | "dump" | "journal" | "focus") => {
    if (type === "task") {
      setTriggerTaskModal(true);
      setCurrentView("tasks");
    } else if (type === "dump") {
      setTriggerDumpModal(true);
      setCurrentView("dump");
    } else if (type === "journal") {
      setTriggerJournalModal(true);
      setCurrentView("journal");
    } else if (type === "focus") {
      setCurrentView("routines");
    }
  };

  const handleSoftDelete = (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => {
    const deletedAt = Date.now();
    if (type === "task") updateTask(id, { deletedAt });
    if (type === "routine") updateRoutine(id, { deletedAt });
    if (type === "journal") updateJournal(id, { deletedAt });
    if (type === "note") updateNote(id, { deletedAt });
    if (type === "dump") updateDump(id, { deletedAt });
    if (type === "project") updateProject(id, { deletedAt });
    if (type === "habit") updateHabit(id, { deletedAt });
    toast.success(`${type.toUpperCase()} moved to Trash.`);
  };

  const handleArchive = (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => {
    const archivedAt = Date.now();
    if (type === "task") updateTask(id, { archivedAt });
    if (type === "routine") updateRoutine(id, { archivedAt });
    if (type === "journal") updateJournal(id, { archivedAt });
    if (type === "note") updateNote(id, { archivedAt });
    if (type === "dump") updateDump(id, { archivedAt });
    if (type === "project") updateProject(id, { archivedAt });
    if (type === "habit") updateHabit(id, { archivedAt });
    toast.success(`${type.toUpperCase()} archived.`);
  };

  const handleUnarchive = (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => {
    const cleanUpdate = { archivedAt: undefined } as any;
    if (type === "task") updateTask(id, cleanUpdate);
    if (type === "routine") updateRoutine(id, cleanUpdate);
    if (type === "journal") updateJournal(id, cleanUpdate);
    if (type === "note") updateNote(id, cleanUpdate);
    if (type === "dump") updateDump(id, cleanUpdate);
    if (type === "project") updateProject(id, cleanUpdate);
    if (type === "habit") updateHabit(id, cleanUpdate);
    toast.success(`${type.toUpperCase()} unarchived.`);
  };

  const handleRestore = (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => {
    const cleanRestore = { deletedAt: undefined, archivedAt: undefined } as any;
    if (type === "task") updateTask(id, cleanRestore);
    if (type === "routine") updateRoutine(id, cleanRestore);
    if (type === "journal") updateJournal(id, cleanRestore);
    if (type === "note") updateNote(id, cleanRestore);
    if (type === "dump") updateDump(id, cleanRestore);
    if (type === "project") updateProject(id, cleanRestore);
    if (type === "habit") updateHabit(id, cleanRestore);
    toast.success(`${type.toUpperCase()} restored successfully.`);
  };

  const handleHardDelete = (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => {
    customConfirm(
      `Delete ${type} forever?`,
      `Are you absolutely sure you want to permanently erase this ${type}? This action cannot be undone.`,
      async () => {
        if (type === "task") await removeTask(id);
        if (type === "routine") await removeRoutine(id);
        if (type === "journal") await removeJournal(id);
        if (type === "note") await removeNote(id);
        if (type === "dump") await removeDump(id);
        if (type === "project") {
          await removeProject(id);
          // Detach tasks linked to project
          tasks.filter(t => t.projectId === id).forEach(t => updateTask(t.id, { projectId: undefined }));
        }
        if (type === "habit") await removeHabit(id);
        toast.success(`${type.toUpperCase()} permanently deleted.`);
      }
    );
  };

  const handleArchiveTask = (id: string) => handleArchive(id, "task");
  const handleUnarchiveTask = (id: string) => handleUnarchive(id, "task");

  const handleArchiveRoutine = (id: string) => handleArchive(id, "routine");
  const handleUnarchiveRoutine = (id: string) => handleUnarchive(id, "routine");

  const handleArchiveJournal = (id: string) => handleArchive(id, "journal");
  const handleUnarchiveJournal = (id: string) => handleUnarchive(id, "journal");

  const handleArchiveNote = (id: string) => handleArchive(id, "note");
  const handleUnarchiveNote = (id: string) => handleUnarchive(id, "note");

  const handleArchiveDump = (id: string) => handleArchive(id, "dump");
  const handleUnarchiveDump = (id: string) => handleUnarchive(id, "dump");

  const handleArchiveProject = (id: string) => handleArchive(id, "project");
  const handleUnarchiveProject = (id: string) => handleUnarchive(id, "project");

  const handleArchiveHabit = (id: string) => handleArchive(id, "habit");
  const handleUnarchiveHabit = (id: string) => handleUnarchive(id, "habit");

  // CRUD actions consuming Firestore
  const handleAddTask = (task: Task) => {
    if (task.recurrence && task.recurrence.instancesToGenerate > 1) {
      const generated = generateRecurringTasks(task);
      generated.forEach(t => addTask(t));
    } else {
      addTask(task);
    }
    toast.success('Task created.');
  };

  const handleUpdateTask = (task: Task) => updateTask(task.id, task);
  const handleDeleteTask = (id: string) => handleSoftDelete(id, "task");

  const handleAddRoutine = (routine: Routine) => {
    addRoutine(routine);
    toast.success('Routine created.');
  };
  const handleUpdateRoutine = (routine: Routine) => updateRoutine(routine.id, routine);
  const handleDeleteRoutine = (id: string) => handleSoftDelete(id, "routine");

  const handleAddJournalEntry = (entry: JournalEntry) => {
    addJournal(entry);
    toast.success('Journal entry saved.');
  };
  const handleUpdateJournalEntry = (entry: JournalEntry) => updateJournal(entry.id, entry);
  const handleDeleteJournalEntry = (id: string) => handleSoftDelete(id, "journal");

  const handleAddNote = (note: Note) => {
    addNote(note);
    toast.success('Note saved.');
  };
  const handleUpdateNote = (note: Note) => updateNote(note.id, note);
  const handleDeleteNote = (id: string) => handleSoftDelete(id, "note");

  const handleAddDump = (dump: Dump) => {
    addDump(dump);
    toast.success('Mind dump stored.');
  };
  const handleDeleteDump = (id: string) => handleSoftDelete(id, "dump");

  const handleAddProject = (project: Project) => {
    addProject(project);
    toast.success('Project created.');
  };
  const handleUpdateProject = (project: Project) => updateProject(project.id, project);
  const handleDeleteProject = (id: string) => handleSoftDelete(id, "project");

  const handleAddHabit = (habit: Habit) => {
    addHabit(habit);
    toast.success('Elastic habit created.');
  };
  const handleUpdateHabit = (habit: Habit) => updateHabit(habit.id, habit);
  const handleDeleteHabit = (id: string) => handleSoftDelete(id, "habit");

  const handleUpdateHabitProgress = (
    habitId: string,
    date: string,
    value: number
  ) => {
    const habit = habits.find((h) => h.id === habitId);
    if (habit) {
      const newHistory = { ...habit.history };
      if (value === 0) delete newHistory[date];
      else newHistory[date] = value;

      const newStreak = calculateHabitStreak({ ...habit, history: newHistory });
      updateHabit(habitId, { history: newHistory, streak: newStreak });
    }
  };

  const convertDumpToTask = (dump: Dump) => {
    setConvertingDump(dump);
    setCurrentView("tasks");
  };
  const convertDumpToNote = (dump: Dump) => {
    setConvertingDump(dump);
    setCurrentView("notes");
  };
  const convertDumpToJournal = (dump: Dump) => {
    setConvertingDump(dump);
    setCurrentView("journal");
  };
  const convertDumpToProject = (dump: Dump) => {
    setConvertingDump(dump);
    setCurrentView("projects");
  };

  const handleConvertComplete = async () => {
    if (!convertingDump) return;

    const now = Date.now();
    // Atomic batch: mark dump converted + any target creation happens
    // in the target module's onAdd. Here we atomically mark the dump.
    if (user) {
      try {
        const batch = writeBatch(db);
        const dumpRef = doc(db, 'users', user.uid, 'dumps', convertingDump.id);
        batch.update(dumpRef, sanitize({
          deletedAt: now,
          convertedAt: now,
          convertedTo: currentView,
          updatedAt: now,
        }) as Record<string, any>);
        await batch.commit();
      } catch (e) {
        console.warn('Batch convert failed, falling back to sequential:', e);
        updateDump(convertingDump.id, {
          deletedAt: now,
          convertedAt: now,
          convertedTo: currentView as any
        });
      }
    } else {
      updateDump(convertingDump.id, {
        deletedAt: now,
        convertedAt: now,
        convertedTo: currentView as any
      });
    }

    // Clear sessionStorage draft on successful conversion
    sessionStorage.removeItem('loah_dump_draft');
    setConvertingDump(null);
    toast.success('Dump successfully converted!');
  };

  const startRoutine = (routineId: string) => {
    const routine = routines.find((r) => r.id === routineId);
    if (routine) {
      setActiveRoutine(routine);
      setPlayerState({
        steps: [...routine.steps],
        currentStepIndex: 0,
        timeElapsedInStep: 0,
        stepLogs: [],
        isPlaying: true,
        isMinimized: false,
      });
      setCurrentView("routine-player");
    }
  };

  const resumePausedRoutine = (paused: PausedRoutine) => {
    setActiveRoutine(paused.routine);
    setPlayerState({
      steps: paused.steps ? paused.steps : paused.routine.steps,
      currentStepIndex: paused.currentStepIndex,
      timeElapsedInStep: paused.timeElapsedInStep,
      stepLogs: paused.stepLogs,
      isPlaying: true,
      isMinimized: false,
    });
    removePaused(paused.id);
    setCurrentView("routine-player");
  };

  const savePausedRoutine = () => {
    if (!activeRoutine) return;
    const pausedId = 'paused-' + Date.now();
    addPaused({
      id: pausedId,
      routine: activeRoutine,
      currentStepIndex: playerState.currentStepIndex,
      timeElapsedInStep: playerState.timeElapsedInStep,
      stepLogs: playerState.stepLogs,
      steps: playerState.steps,
      pausedAt: Date.now(),
    });
    setActiveRoutine(null);
    setCurrentView("routines");
    toast.success('Routine paused & saved successfully.');
  };

  const scheduleRoutine = (templateId: string, startTime: number) => {
    const template = routines.find((r) => r.id === templateId);
    if (!template) return;
    const newInstance: Routine = {
      ...template,
      id: 'routine-inst-' + Date.now(),
      type: "once",
      startTime: startTime,
      title: template.title,
    };
    addRoutine(newInstance);
  };

  const scheduleHabit = (habitId: string, startTime: number) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;
    const duration = habit.goal.type === "duration" ? habit.goal.target * 60 : 900;
    const newRoutine: Routine = {
      id: `habit-${habit.id}-${Date.now()}`,
      title: habit.title,
      color: habit.color,
      type: "once",
      createdAt: Date.now(),
      startTime: startTime,
      steps: [
        {
          id: Date.now().toString(),
          title: habit.title,
          durationSeconds: duration,
          linkedHabitId: habit.id,
        },
      ],
    };
    addRoutine(newRoutine);
  };

  const unscheduleItem = (id: string, type: "task" | "routine") => {
    if (type === "task") {
      const task = tasks.find((t) => t.id === id);
      if (task) updateTask(id, { startTime: undefined });
    } else {
      const routine = routines.find((r) => r.id === id);
      if (routine) updateRoutine(id, { startTime: undefined });
    }
  };

  const startTaskFocus = (task: Task) => {
    const tempRoutine: Routine = {
      id: `task-${task.id}`,
      title: "Task Focus",
      color: "bg-black",
      type: "once",
      createdAt: Date.now(),
      steps: [
        {
          id: task.id,
          title: task.title,
          durationSeconds: (task.duration || 30) * 60,
          linkedTaskId: task.id,
        },
      ],
      subtasks: task.subtasks,
    };
    setActiveRoutine(tempRoutine);
    setPlayerState({
      steps: [...tempRoutine.steps],
      currentStepIndex: 0,
      timeElapsedInStep: 0,
      stepLogs: [],
      isPlaying: true,
      isMinimized: false,
    });
    setCurrentView("routine-player");
  };

  const startHabitFocus = (habit: Habit) => {
    let durationSeconds = 30 * 60;
    if (habit.goal.type === "duration")
      durationSeconds = habit.goal.target * 60;
    else if (habit.type === "elastic" && habit.elasticConfig)
      durationSeconds = habit.elasticConfig.elite.target * 60;

    const tempRoutine: Routine = {
      id: `habit-focus-${habit.id}`,
      title: `${habit.title} Session`,
      color: habit.color,
      type: "once",
      createdAt: Date.now(),
      steps: [
        {
          id: habit.id,
          title: habit.title,
          durationSeconds: durationSeconds,
          linkedHabitId: habit.id,
        },
      ],
    };
    setActiveRoutine(tempRoutine);
    setPlayerState({
      steps: [...tempRoutine.steps],
      currentStepIndex: 0,
      timeElapsedInStep: 0,
      stepLogs: [],
      isPlaying: true,
      isMinimized: false,
    });
    setCurrentView("routine-player");
  };

  const handleStepComplete = () => {
    if (!activeRoutine) return;
    const currentStep = playerState.steps[playerState.currentStepIndex];
    const log: StepLog = {
      stepId: currentStep.id,
      title: currentStep.title,
      expectedDuration: currentStep.durationSeconds,
      actualDuration: playerState.timeElapsedInStep,
    };
    const newLogs = [...playerState.stepLogs, log];

    if (playerState.currentStepIndex < playerState.steps.length - 1) {
      setPlayerState((prev) => ({
        ...prev,
        currentStepIndex: prev.currentStepIndex + 1,
        timeElapsedInStep: 0,
        stepLogs: newLogs,
        isPlaying: true,
      }));
    } else {
      handleRoutineFinish(activeRoutine, newLogs);
    }
  };

  const handleRoutineFinish = async (routine: Routine, logs: StepLog[]) => {
    const actualDuration = logs.reduce((acc, l) => acc + l.actualDuration, 0);
    const now = Date.now();
    setActiveRoutine(null);

    const sessionId = `session-${now}-${Math.random().toString(36).substr(2, 9)}`;
    const newSession: FocusSession = {
      id: sessionId,
      routineId: routine.id,
      routineTitle: routine.title,
      startTime: now - actualDuration * 1000,
      endTime: now,
      durationSeconds: actualDuration,
      completedSteps: logs.length,
      totalSteps: routine.steps.length,
      logs: logs,
    };

    // Compute habit updates
    const todayStr = new Date().toISOString().split("T")[0];
    const habitWriteMap: Record<string, { history: Record<string, number>; streak: number }> = {};

    logs.forEach((log) => {
      const originalStep =
        routine.steps.find((s) => s.id === log.stepId) ||
        playerState.steps.find((s) => s.id === log.stepId);
      if (originalStep && originalStep.linkedHabitId) {
        const hId = originalStep.linkedHabitId;
        const habit = habits.find(h => h.id === hId);
        if (habit) {
          const currentVal = habit.history[todayStr] || 0;
          const safeCurrentVal = currentVal === -1 ? 0 : currentVal;
          const durationIncrement = log.actualDuration / 60;
          let newValue = safeCurrentVal;
          if (habit.type === "elastic")
            newValue = safeCurrentVal + durationIncrement;
          else {
            if (habit.goal.type === "duration")
              newValue = safeCurrentVal + durationIncrement;
            else newValue = safeCurrentVal + 1;
          }
          const newHistory = { ...habit.history, [todayStr]: parseFloat(newValue.toFixed(2)) };
          const newStreak = calculateHabitStreak({ ...habit, history: newHistory });
          habitWriteMap[hId] = { history: newHistory, streak: newStreak };
        }
      }
    });

    // Attempt atomic batch write for all related documents
    if (user) {
      try {
        const batch = writeBatch(db);

        // 1. Create session document
        const sessionRef = doc(db, 'users', user.uid, 'sessions', sessionId);
        batch.set(sessionRef, sanitize({ ...newSession, userId: user.uid, createdAt: now, updatedAt: now, version: 1 }) as Record<string, any>);

        // 2. Mark routine/task as completed if one-shot
        if (routine.type === "once") {
          if (routine.id.startsWith("task-")) {
            const taskId = routine.steps[0].id;
            const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
            batch.update(taskRef, sanitize({ isCompleted: true, completedAt: now, updatedAt: now }) as Record<string, any>);
          } else {
            const routineRef = doc(db, 'users', user.uid, 'routines', routine.id);
            batch.update(routineRef, sanitize({ completedAt: now, updatedAt: now }) as Record<string, any>);
          }
        }

        // 3. Update all affected habits
        Object.entries(habitWriteMap).forEach(([hId, updates]) => {
          const habitRef = doc(db, 'users', user.uid, 'habits', hId);
          batch.update(habitRef, sanitize({ ...updates, updatedAt: now }) as Record<string, any>);
        });

        await batch.commit();
      } catch (e) {
        console.warn('Atomic routine finish batch failed, falling back to sequential writes:', e);
        // Fallback: sequential writes via hooks
        addSession(newSession);
        if (routine.type === "once") {
          if (routine.id.startsWith("task-")) {
            updateTask(routine.steps[0].id, { isCompleted: true, completedAt: now });
          } else {
            updateRoutine(routine.id, { completedAt: now });
          }
        }
        Object.entries(habitWriteMap).forEach(([hId, updates]) => {
          updateHabit(hId, updates);
        });
      }
    } else {
      // Guest mode: sequential writes via hooks (localStorage)
      addSession(newSession);
      if (routine.type === "once") {
        if (routine.id.startsWith("task-")) {
          updateTask(routine.steps[0].id, { isCompleted: true, completedAt: now });
        } else {
          updateRoutine(routine.id, { completedAt: now });
        }
      }
      Object.entries(habitWriteMap).forEach(([hId, updates]) => {
        updateHabit(hId, updates);
      });
    }

    toast.success('Sequence finished! Excellent work.');
    setCurrentView("dashboard");
  };

  const toggleTaskSubtask = (routineId: string, subtaskId: string) => {
    let taskId = "";
    if (routineId.startsWith("task-")) taskId = routineId.replace("task-", "");
    else {
      const task = tasks.find((t) =>
        t.subtasks?.some((s) => s.id === subtaskId)
      );
      if (task) taskId = task.id;
    }

    if (taskId) {
      const task = tasks.find(t => t.id === taskId);
      if (task && task.subtasks) {
        const updatedSubtasks = task.subtasks.map((s) =>
          s.id === subtaskId ? { ...s, isCompleted: !s.isCompleted } : s
        );
        updateTask(taskId, { subtasks: updatedSubtasks });

        if (activeRoutine && activeRoutine.id === `task-${taskId}`)
          setActiveRoutine((prevRoutine) =>
            prevRoutine
              ? { ...prevRoutine, subtasks: updatedSubtasks }
              : null
          );
      }
    }
  };

  const handleTimeAdjustment = (seconds: number) => {
    setPlayerState((prev) => {
      let newElapsed = prev.timeElapsedInStep - seconds;
      if (newElapsed < 0) newElapsed = 0;
      return { ...prev, timeElapsedInStep: newElapsed };
    });
  };

  const handleRemoveStep = (index: number) => {
    if (playerState.steps.length <= 1) {
      setActiveRoutine(null);
      setCurrentView("dashboard");
      return;
    }

    setPlayerState((prev) => {
      const newSteps = [...prev.steps];
      newSteps.splice(index, 1);
      let newIndex = prev.currentStepIndex;
      let newElapsed = prev.timeElapsedInStep;

      if (index < prev.currentStepIndex) {
        newIndex = prev.currentStepIndex - 1;
      } else if (index === prev.currentStepIndex) {
        newElapsed = 0;
      }

      if (newIndex >= newSteps.length) {
        newIndex = newSteps.length - 1;
      }

      return {
        ...prev,
        steps: newSteps,
        currentStepIndex: newIndex,
        timeElapsedInStep: newElapsed,
      };
    });
  };

  const exitPlayer = () => {
    customConfirm(
      'Exit Timer?',
      'Are you sure you want to exit the timer? Current step progress will be discarded.',
      () => {
        setActiveRoutine(null);
        setCurrentView("dashboard");
      },
      'warning',
      'Discard & Exit'
    );
  };

  const toggleTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      const newStatus = !task.isCompleted;
      updateTask(taskId, {
        isCompleted: newStatus,
        completedAt: newStatus ? Date.now() : undefined
      });
      toast.success(newStatus ? 'Task completed!' : 'Task reopened.');
    }
  };

  const handleDeleteActivity = (
    id: string,
    type: "task" | "session" | "journal"
  ) => {
    if (type === "task") toggleTask(id);
    else if (type === "session") removeSession(id);
    else if (type === "journal") handleDeleteJournalEntry(id);
  };

  // Reorder index helpers
  const handleReorderRoutines = (newOrder: Routine[]) => {
    newOrder.forEach((r, idx) => {
      updateRoutine(r.id, { version: idx }); // Use version as sorting order
    });
  };
  const handleReorderHabits = (newOrder: Habit[]) => {
    newOrder.forEach((h, idx) => {
      updateHabit(h.id, { version: idx });
    });
  };
  const handleReorderProjects = (newOrder: Project[]) => {
    newOrder.forEach((p, idx) => {
      updateProject(p.id, { version: idx });
    });
  };
  const handleReorderNotes = (newOrder: Note[]) => {
    newOrder.forEach((n, idx) => {
      updateNote(n.id, { version: idx });
    });
  };

  const handleResetApp = () => {
    customConfirm(
      'Wipe Database?',
      'This will securely wipe all sync data. This cannot be undone.',
      async () => {
        if (!user) return;
        const collections = ['tasks', 'routines', 'journal', 'notes', 'dumps', 'projects', 'habits', 'sessions', 'pausedRoutines'];
        for (const col of collections) {
          const snapshot = await getDocs(collection(db, 'users', user.uid, col));
          snapshot.forEach(docSnap => deleteDoc(doc(db, 'users', user.uid, col, docSnap.id)));
        }
        toast.success('App database reset.');
        window.location.reload();
      }
    );
  };

  const activeTasks = useMemo(() => tasks.filter((t) => !t.deletedAt), [tasks]);
  const activeRoutines = useMemo(() => routines.filter((r) => !r.deletedAt), [routines]);
  const activeNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);
  const activeProjects = useMemo(() => projects.filter((p) => !p.deletedAt), [projects]);
  const activeHabits = useMemo(() => habits.filter((h) => !h.deletedAt), [habits]);

  const renderMiniPlayer = () => {
    if (activeRoutine && playerState.isMinimized) {
      const currentStep = playerState.steps[playerState.currentStepIndex];
      const stepDuration = currentStep.durationSeconds;
      const timeLeft = stepDuration - playerState.timeElapsedInStep;

      return (
        <MiniPlayer
          routine={activeRoutine}
          currentStep={currentStep}
          timeElapsed={playerState.timeElapsedInStep}
          isPlaying={playerState.isPlaying}
          onTogglePlay={() =>
            setPlayerState((prev) => ({ ...prev, isPlaying: !prev.isPlaying }))
          }
          onNext={handleStepComplete}
          onExpand={() => {
            setPlayerState((prev) => ({ ...prev, isMinimized: false }));
            setCurrentView("routine-player");
          }}
          timeLeft={timeLeft}
          isOvertime={timeLeft < 0}
        />
      );
    }
    return null;
  };

  // 1. Auth Loading State (Pulsing Logo Loading Screen)
  if (authLoading || (user && profileLoading)) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F5F7F6]">
        {/* Pulsing LOAH Logo Mark */}
        <div className="w-24 h-24 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center shadow-lg relative animate-pulse">
          {/* Inner Teal circle */}
          <div className="w-16 h-16 rounded-xl bg-[#5FA8A3] flex items-center justify-center shadow-inner">
            <span className="text-3xl font-black text-white select-none">L</span>
          </div>
        </div>
        <span className="mt-6 text-sm font-semibold tracking-wider text-[#2F4858] uppercase animate-pulse">
          Opening your brain's home...
        </span>
      </div>
    );
  }

  // 2. Unauthenticated View (Not signed in, Not in Guest Mode)
  if (!user && !isGuestMode) {
    if (currentView === "auth") {
      return (
        <AuthPage
          onGuestMode={() => {
            localStorage.setItem('loah_guest_mode', 'true');
            setIsGuestMode(true);
            setCurrentView("dashboard");
          }}
        />
      );
    }
    // Default to Landing marketing page
    return (
      <Home
        onNavigate={(view) => {
          if (view === "dashboard") {
            localStorage.setItem('loah_guest_mode', 'true');
            setIsGuestMode(true);
            setCurrentView("dashboard");
          } else {
            setCurrentView(view as ViewState);
          }
        }}
      />
    );
  }

  return (
    <>
        {/* Onboarding Flow visual overlay */}
        {profile && !profileLoading && !profile.onboardingComplete && (
          <OnboardingFlow onComplete={handleOnboardingComplete} />
        )}

        {/* Local Storage Migration Modal */}
        <ConfirmModal
          isOpen={migrationModalOpen}
          title="Migrate Previous Session Data?"
          message="We detected productivity data from a previous guest session. Would you like to import it to your new secure account?"
          confirmLabel="Import Data"
          cancelLabel="Start Fresh"
          variant="info"
          onConfirm={handleMigrateData}
          onCancel={handleStartFresh}
        />

        {/* Global Confirm Modal */}
        <ConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmLabel={confirmModal.confirmLabel}
          cancelLabel={confirmModal.cancelLabel}
          variant={confirmModal.variant}
          onConfirm={confirmModal.onConfirm}
          onCancel={confirmModal.onCancel}
        />

        {/* Settings Modal */}
        <AccountSettings
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onExportData={handleExportData}
          onDeleteAccount={handleDeleteAccount}
          onSyncDrive={handleManualDriveSync}
          onConnectDrive={handleConnectDrive}
        />

        {currentView === "home" ? (
          <Home onNavigate={(view) => setCurrentView(view as ViewState)} />
        ) : (
          <Layout
            currentView={currentView}
            onViewChange={setCurrentView}
            miniPlayer={renderMiniPlayer()}
            uiScale={uiScale}
            onScaleChange={setUiScale}
            syncIndicator={<SyncIndicator isSyncing={isAnySyncing} />}
            onSettingsClick={() => setSettingsOpen(true)}
            userProfile={profile}
            onSignOut={handleSignOut}
          >
            {currentView === "routine-player" && activeRoutine && !playerState.isMinimized && (
              <ErrorBoundary>
                <RoutinePlayer
                  routine={activeRoutine}
                  steps={playerState.steps}
                  currentStepIndex={playerState.currentStepIndex}
                  timeElapsedInStep={playerState.timeElapsedInStep}
                  isPlaying={playerState.isPlaying}
                  tasks={activeTasks}
                  habits={activeHabits}
                  onTogglePlay={() => setPlayerState((prev) => ({ ...prev, isPlaying: !prev.isPlaying }))}
                  onStepComplete={handleStepComplete}
                  onStepsReorder={(newSteps) => setPlayerState((prev) => ({ ...prev, steps: newSteps }))}
                  onMinimize={() => {
                    setPlayerState((prev) => ({ ...prev, isMinimized: true }));
                    setCurrentView("dashboard");
                  }}
                  onExit={exitPlayer}
                  onSave={savePausedRoutine}
                  onToggleSubtask={toggleTaskSubtask}
                  onAdjustTime={handleTimeAdjustment}
                  onStepRemove={handleRemoveStep}
                />
              </ErrorBoundary>
            )}

            {currentView === "dashboard" && (
              <ErrorBoundary>
                <Dashboard
                  tasks={activeTasks}
                  routines={activeRoutines}
                  notes={activeNotes}
                  focusSessions={focusSessions}
                  journalEntries={journalEntries}
                  onStartRoutine={startRoutine}
                  onViewChange={setCurrentView}
                  onQuickAction={handleQuickAction}
                  onExport={handleExportData}
                  onImport={() => {}}
                />
              </ErrorBoundary>
            )}

            {currentView === "activity" && (
              <ErrorBoundary>
                <ActivityModule
                  tasks={tasks}
                  focusSessions={focusSessions}
                  journalEntries={journalEntries}
                  onDeleteActivity={handleDeleteActivity}
                  onBack={() => setCurrentView("dashboard")}
                />
              </ErrorBoundary>
            )}

            {currentView === "calendar" && (
              <ErrorBoundary>
                <CalendarModule
                  tasks={activeTasks}
                  routines={activeRoutines}
                  habits={activeHabits}
                  projects={activeProjects}
                  onUpdateTask={handleUpdateTask}
                  focusSessions={focusSessions}
                  onStartTask={startTaskFocus}
                  onScheduleRoutine={scheduleRoutine}
                  onStartRoutine={startRoutine}
                  onUpdateRoutine={handleUpdateRoutine}
                  onScheduleHabit={scheduleHabit}
                  onUnschedule={unscheduleItem}
                />
              </ErrorBoundary>
            )}

            {currentView === "tasks" && (
              <ErrorBoundary>
                <TaskModule
                  tasks={tasks}
                  projects={activeProjects}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onStartTask={startTaskFocus}
                  onToggleTask={toggleTask}
                  convertingDump={convertingDump}
                  onClearConvertingDump={() => setConvertingDump(null)}
                  onConvertComplete={handleConvertComplete}
                  onArchiveTask={handleArchiveTask}
                  onUnarchiveTask={handleUnarchiveTask}
                  autoTrigger={triggerTaskModal}
                  onAutoTriggerHandled={() => setTriggerTaskModal(false)}
                />
              </ErrorBoundary>
            )}

            {currentView === "routines" && (
              <ErrorBoundary>
                <RoutineModule
                  routines={routines}
                  habits={activeHabits}
                  pausedRoutines={pausedRoutines}
                  onAddRoutine={handleAddRoutine}
                  onUpdateRoutine={handleUpdateRoutine}
                  onDeleteRoutine={handleDeleteRoutine}
                  onStartRoutine={startRoutine}
                  onResumeRoutine={resumePausedRoutine}
                  onDiscardPaused={(id) => removePaused(id)}
                  tasks={activeTasks}
                  onArchiveRoutine={handleArchiveRoutine}
                  onUnarchiveRoutine={handleUnarchiveRoutine}
                  onReorder={handleReorderRoutines}
                />
              </ErrorBoundary>
            )}

            {currentView === "notes" && (
              <ErrorBoundary>
                <NotesModule
                  notes={notes}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                  convertingDump={convertingDump}
                  onClearConvertingDump={() => setConvertingDump(null)}
                  onConvertComplete={handleConvertComplete}
                  onArchiveNote={handleArchiveNote}
                  onUnarchiveNote={handleUnarchiveNote}
                  onReorder={handleReorderNotes}
                />
              </ErrorBoundary>
            )}

            {currentView === "journal" && (
              <ErrorBoundary>
                <JournalModule
                  entries={journalEntries}
                  onAddEntry={handleAddJournalEntry}
                  onUpdateEntry={handleUpdateJournalEntry}
                  onDeleteEntry={handleDeleteJournalEntry}
                  clearPrompt={() => setJournalPrompt("")}
                  initialContent={journalPrompt}
                  convertingDump={convertingDump}
                  onClearConvertingDump={() => setConvertingDump(null)}
                  onConvertComplete={handleConvertComplete}
                  onArchiveEntry={handleArchiveJournal}
                  onUnarchiveEntry={handleUnarchiveJournal}
                  autoTrigger={triggerJournalModal}
                  onAutoTriggerHandled={() => setTriggerJournalModal(false)}
                  adhdProfile={profile?.adhdProfile || []}
                />
              </ErrorBoundary>
            )}

            {currentView === "trash" && (
              <ErrorBoundary>
                <RestoreModule
                  tasks={tasks}
                  routines={routines}
                  journalEntries={journalEntries}
                  notes={notes}
                  dumps={dumps}
                  projects={projects}
                  habits={habits}
                  onRestore={handleRestore}
                  onDeleteForever={handleHardDelete}
                  onExport={handleExportData}
                  onImport={() => {}}
                  onReset={handleResetApp}
                />
              </ErrorBoundary>
            )}

            {currentView === "dump" && (
              <ErrorBoundary>
                <BrainDumpModule
                  dumps={dumps}
                  onAddDump={handleAddDump}
                  onDeleteDump={handleDeleteDump}
                  onConvertToTask={convertDumpToTask}
                  onConvertToNote={convertDumpToNote}
                  onConvertToJournal={convertDumpToJournal}
                  onConvertToProject={convertDumpToProject}
                  onArchiveDump={handleArchiveDump}
                  onUnarchiveDump={handleUnarchiveDump}
                  autoTrigger={triggerDumpModal}
                  onAutoTriggerHandled={() => setTriggerDumpModal(false)}
                />
              </ErrorBoundary>
            )}

            {currentView === "projects" && (
              <ErrorBoundary>
                <ProjectModule
                  projects={projects}
                  tasks={tasks}
                  focusSessions={focusSessions}
                  onAddProject={handleAddProject}
                  onUpdateProject={handleUpdateProject}
                  onDeleteProject={handleDeleteProject}
                  convertingDump={convertingDump}
                  onClearConvertingDump={() => setConvertingDump(null)}
                  onConvertComplete={handleConvertComplete}
                  onArchiveProject={handleArchiveProject}
                  onUnarchiveProject={handleUnarchiveProject}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onStartTask={startTaskFocus}
                  onToggleTask={toggleTask}
                  onReorder={handleReorderProjects}
                />
              </ErrorBoundary>
            )}

            {currentView === "habits" && (
              <ErrorBoundary>
                <HabitModule
                  habits={habits}
                  onAddHabit={handleAddHabit}
                  onUpdateHabit={handleUpdateHabit}
                  onDeleteHabit={handleDeleteHabit}
                  onArchiveHabit={handleArchiveHabit}
                  onUnarchiveHabit={handleUnarchiveHabit}
                  onUpdateProgress={handleUpdateHabitProgress}
                  onStartFocus={startHabitFocus}
                  onReorder={handleReorderHabits}
                />
              </ErrorBoundary>
            )}
          </Layout>
        )}
      </>
  );
};

export default App;
