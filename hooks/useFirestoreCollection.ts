import { useEffect, useState, useCallback, useRef } from 'react';
import {
  collection, query, onSnapshot,
  updateDoc, deleteDoc, doc, setDoc,
  QueryConstraint
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { sanitize } from '../utils/sanitize';

const LOCAL_STORAGE_KEYS: Record<string, string> = {
  tasks: "lifeflow_tasks",
  routines: "lifeflow_routines",
  journal: "lifeflow_journal",
  notes: "lifeflow_notes",
  dumps: "lifeflow_dumps",
  projects: "lifeflow_projects",
  habits: "lifeflow_habits",
  sessions: "lifeflow_sessions",
  pausedRoutines: "lifeflow_paused_routines",
};

export function useFirestoreCollection<T extends { id: string }>(
  userId: string | null,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Track pending writes for offline queue count
  const pendingWritesRef = useRef(0);

  // Helper: persist current data array to localStorage as a cache
  const cacheToLocal = useCallback((items: T[]) => {
    const key = LOCAL_STORAGE_KEYS[collectionName];
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch (e) {
        console.warn(`[Cache] Failed to write ${collectionName} to localStorage`, e);
      }
    }
  }, [collectionName]);

  // Helper: load items from localStorage cache
  const loadLocal = useCallback((): T[] => {
    const key = LOCAL_STORAGE_KEYS[collectionName];
    if (key) {
      try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) as T[] : [];
      } catch (e) {
        console.error(`Error loading offline ${collectionName}`, e);
      }
    }
    return [];
  }, [collectionName]);

  // Real-time listener for authenticated users, localStorage for guests
  useEffect(() => {
    if (!userId) {
      setData(loadLocal());
      setLoading(false);
      return;
    }

    setLoading(true);
    const ref = collection(db, 'users', userId, collectionName);
    const q = query(ref, ...constraints);

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as T[];
        setData(docs);
        cacheToLocal(docs); // Cache every snapshot to localStorage
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.warn(`[Firestore] ${collectionName} listener error (falling back to cache):`, err);
        setError('Failed to sync with cloud. Running in local offline mode.');
        setData(loadLocal());
        setLoading(false);
      }
    );

    return unsub;
  }, [userId, collectionName, loadLocal, cacheToLocal]);

  /**
   * ADD — Optimistic insert with rollback on Firestore error.
   * For guests: writes directly to localStorage.
   * For authenticated: inserts into local state immediately, then writes to Firestore.
   */
  const add = useCallback(async (item: Omit<T, 'id'> & { id?: string }) => {
    const now = Date.now();
    const generatedId = item.id || `${collectionName}-${now}-${Math.random().toString(36).substr(2, 9)}`;
    const newItem = {
      ...item,
      id: generatedId,
      createdAt: (item as any).createdAt || now,
      updatedAt: now,
      version: 1,
    } as unknown as T;

    // Guest mode: write to localStorage only
    if (!userId) {
      setData(prev => {
        const next = [newItem, ...prev.filter(x => x.id !== generatedId)];
        cacheToLocal(next);
        return next;
      });
      return generatedId;
    }

    // Optimistic insert: update local state immediately
    setData(prev => [newItem, ...prev.filter(x => x.id !== generatedId)]);
    setSyncing(true);
    pendingWritesRef.current++;

    try {
      const ref = collection(db, 'users', userId, collectionName);
      const docRef = doc(ref, generatedId);
      await setDoc(docRef, sanitize({
        ...newItem,
        userId,
      }) as Record<string, any>);
      return generatedId;
    } catch (e) {
      console.warn(`[Firestore add error] Rolling back optimistic insert for ${collectionName}:`, e);
      // Rollback: remove the optimistically added item
      setData(prev => prev.filter(x => x.id !== generatedId));
      // Fallback: save to localStorage for offline resilience
      const localData = loadLocal();
      cacheToLocal([newItem, ...localData.filter(x => x.id !== generatedId)]);
      return generatedId;
    } finally {
      pendingWritesRef.current--;
      if (pendingWritesRef.current <= 0) {
        pendingWritesRef.current = 0;
        setSyncing(false);
      }
    }
  }, [userId, collectionName, cacheToLocal, loadLocal]);

  /**
   * UPDATE — Optimistic update with rollback on Firestore error.
   * Snapshots previous item state before applying update.
   * Increments version automatically.
   */
  const update = useCallback(async (id: string, updates: Partial<T>) => {
    const now = Date.now();

    // Guest mode: write to localStorage only
    if (!userId) {
      setData(prev => {
        const next = prev.map(item =>
          item.id === id ? { ...item, ...updates, updatedAt: now } as unknown as T : item
        );
        cacheToLocal(next);
        return next;
      });
      return;
    }

    // Snapshot current item for rollback
    let snapshot: T | undefined;
    setData(prev => {
      snapshot = prev.find(item => item.id === id);
      const currentVersion = (snapshot as any)?.version || 0;
      return prev.map(item =>
        item.id === id
          ? { ...item, ...updates, updatedAt: now, version: currentVersion + 1 } as unknown as T
          : item
      );
    });

    setSyncing(true);
    pendingWritesRef.current++;

    try {
      const ref = doc(db, 'users', userId, collectionName, id);
      const currentVersion = (snapshot as any)?.version || 0;
      const cleanUpdates = sanitize({
        ...updates,
        updatedAt: now,
        version: currentVersion + 1,
      });
      delete (cleanUpdates as any).id;
      await updateDoc(ref, cleanUpdates as Record<string, any>);
    } catch (e) {
      console.warn(`[Firestore update error] Rolling back optimistic update for ${collectionName}/${id}:`, e);
      // Rollback to snapshot
      if (snapshot) {
        setData(prev => prev.map(item => item.id === id ? snapshot! : item));
      }
    } finally {
      pendingWritesRef.current--;
      if (pendingWritesRef.current <= 0) {
        pendingWritesRef.current = 0;
        setSyncing(false);
      }
    }
  }, [userId, collectionName, cacheToLocal]);

  /**
   * REMOVE — Optimistic delete with rollback on Firestore error.
   * Snapshots the item before removing so it can be re-inserted on failure.
   */
  const remove = useCallback(async (id: string) => {
    // Guest mode: remove from localStorage only
    if (!userId) {
      setData(prev => {
        const next = prev.filter(item => item.id !== id);
        cacheToLocal(next);
        return next;
      });
      return;
    }

    // Snapshot for rollback
    let snapshot: T | undefined;
    let snapshotIndex = -1;
    setData(prev => {
      snapshotIndex = prev.findIndex(item => item.id === id);
      snapshot = prev[snapshotIndex];
      return prev.filter(item => item.id !== id);
    });

    setSyncing(true);
    pendingWritesRef.current++;

    try {
      await deleteDoc(doc(db, 'users', userId, collectionName, id));
    } catch (e) {
      console.warn(`[Firestore delete error] Rolling back optimistic delete for ${collectionName}/${id}:`, e);
      // Rollback: re-insert snapshot at original position
      if (snapshot) {
        setData(prev => {
          const next = [...prev];
          const insertAt = Math.min(snapshotIndex, next.length);
          next.splice(insertAt, 0, snapshot!);
          return next;
        });
      }
    } finally {
      pendingWritesRef.current--;
      if (pendingWritesRef.current <= 0) {
        pendingWritesRef.current = 0;
        setSyncing(false);
      }
    }
  }, [userId, collectionName, cacheToLocal]);

  return { data, loading, error, syncing, add, update, remove, pendingWrites: pendingWritesRef.current };
}
export default useFirestoreCollection;
