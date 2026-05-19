import { useEffect, useState, useCallback } from 'react';
import {
  collection, query, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc,
  QueryConstraint
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { sanitize } from '../utils/sanitize';

export function useFirestoreCollection<T extends { id: string }>(
  userId: string | null,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!userId) { 
      setData([]);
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
        console.error(`[Firestore] ${collectionName} loading error:`, err);
        setError('Failed to load data. Check your connection.');
        setLoading(false);
      }
    );

    return unsub;
  }, [userId, collectionName]);

  const add = useCallback(async (item: Omit<T, 'id'>) => {
    if (!userId) return null;
    setSyncing(true);
    try {
      const ref = collection(db, 'users', userId, collectionName);
      const now = Date.now();
      const docRef = await addDoc(ref, sanitize({
        ...item,
        userId,
        createdAt: now,
        updatedAt: now,
        version: 1,
      }));
      return docRef.id;
    } catch (e) {
      console.error('[Firestore add error]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const update = useCallback(async (id: string, updates: Partial<T>) => {
    if (!userId) return;
    setSyncing(true);
    try {
      const ref = doc(db, 'users', userId, collectionName, id);
      const cleanUpdates = sanitize({
        ...updates,
        updatedAt: Date.now(),
      });
      // We exclude `id` from written update properties
      delete (cleanUpdates as any).id;
      await updateDoc(ref, cleanUpdates as any);
    } catch (e) {
      console.error('[Firestore update error]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const remove = useCallback(async (id: string) => {
    if (!userId) return;
    setSyncing(true);
    try {
      await deleteDoc(doc(db, 'users', userId, collectionName, id));
    } catch (e) {
      console.error('[Firestore delete error]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  return { data, loading, error, syncing, add, update, remove };
}
export default useFirestoreCollection;
