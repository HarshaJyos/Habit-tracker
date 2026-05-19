import { useEffect, useState, useCallback } from 'react';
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

  // Helper to load items from local storage
  const loadLocal = useCallback(() => {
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
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.warn(`[Firestore] ${collectionName} loading error (falling back to local):`, err);
        setError('Failed to sync with cloud. Running in local offline mode.');
        setData(loadLocal());
        setLoading(false);
      }
    );

    return unsub;
  }, [userId, collectionName, loadLocal]);

  const add = useCallback(async (item: Omit<T, 'id'> & { id?: string }) => {
    const now = Date.now();
    const generatedId = item.id || `${collectionName}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newItem = {
      ...item,
      id: generatedId,
      createdAt: (item as any).createdAt || now,
      updatedAt: now,
      version: 1,
    } as unknown as T;

    const saveLocal = () => {
      const key = LOCAL_STORAGE_KEYS[collectionName];
      if (key) {
        setData(prev => {
          const filtered = prev.filter(x => x.id !== generatedId);
          const next = [newItem, ...filtered];
          localStorage.setItem(key, JSON.stringify(next));
          return next;
        });
      }
    };

    if (!userId) {
      saveLocal();
      return generatedId;
    }

    setSyncing(true);
    try {
      const ref = collection(db, 'users', userId, collectionName);
      const docRef = doc(ref, generatedId) as any;
      await setDoc(docRef, sanitize({
        ...newItem,
        userId,
      }) as any);
      saveLocal();
      return generatedId;
    } catch (e) {
      console.warn(`[Firestore add error, falling back to local for ${collectionName}]`, e);
      saveLocal();
      return generatedId;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const update = useCallback(async (id: string, updates: Partial<T>) => {
    const now = Date.now();

    const updateLocal = () => {
      const key = LOCAL_STORAGE_KEYS[collectionName];
      if (key) {
        setData(prev => {
          const next = prev.map(item => item.id === id ? { ...item, ...updates, updatedAt: now } as unknown as T : item);
          localStorage.setItem(key, JSON.stringify(next));
          return next;
        });
      }
    };

    if (!userId) {
      updateLocal();
      return;
    }

    setSyncing(true);
    try {
      const ref = doc(db, 'users', userId, collectionName, id);
      const cleanUpdates = sanitize({
        ...updates,
        updatedAt: now,
      });
      delete (cleanUpdates as any).id;
      await updateDoc(ref, cleanUpdates as any);
      updateLocal();
    } catch (e) {
      console.warn(`[Firestore update error, falling back to local for ${collectionName}]`, e);
      updateLocal();
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const remove = useCallback(async (id: string) => {
    const removeLocal = () => {
      const key = LOCAL_STORAGE_KEYS[collectionName];
      if (key) {
        setData(prev => {
          const next = prev.filter(item => item.id !== id);
          localStorage.setItem(key, JSON.stringify(next));
          return next;
        });
      }
    };

    if (!userId) {
      removeLocal();
      return;
    }

    setSyncing(true);
    try {
      await deleteDoc(doc(db, 'users', userId, collectionName, id));
      removeLocal();
    } catch (e) {
      console.warn(`[Firestore delete error, falling back to local for ${collectionName}]`, e);
      removeLocal();
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  return { data, loading, error, syncing, add, update, remove };
}
export default useFirestoreCollection;
