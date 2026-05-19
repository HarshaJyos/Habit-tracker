import { useEffect, useRef, useCallback } from 'react';
import { syncGoogleDriveBackup } from '../utils/googleDriveSync';
import { useToast } from './useToast';

export const useDriveAutoSync = (
  user: any,
  isAnySyncing: boolean,
  triggerDependencies: any[]
) => {
  const toast = useToast();
  const syncInProgress = useRef(false);
  const dirty = useRef(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  // Keep latest refs to avoid dependency cycle re-triggers
  const stateRef = useRef({ user, isAnySyncing, toast });
  useEffect(() => {
    stateRef.current = { user, isAnySyncing, toast };
  }, [user, isAnySyncing, toast]);

  // Initialize Broadcast Channel
  useEffect(() => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('loah_drive_sync_channel');
      channel.current.onmessage = (event) => {
        if (event.data === 'SYNC_START') {
          syncInProgress.current = true;
        } else if (event.data === 'SYNC_END') {
          syncInProgress.current = false;
        }
      };
    }
    return () => {
      channel.current?.close();
    };
  }, []);

  const executeSync = useCallback(async (isSilent = false) => {
    const { user: currentUser, isAnySyncing: currentlySyncing, toast: currentToast } = stateRef.current;
    const token = localStorage.getItem('google_drive_access_token');
    
    if (!currentUser || !token || syncInProgress.current || currentlySyncing) return;

    syncInProgress.current = true;
    channel.current?.postMessage('SYNC_START');
    
    try {
      if (!isSilent) currentToast.info('Auto-saving backup to Google Drive...', { id: 'drive-sync' });
      await syncGoogleDriveBackup(token);
      dirty.current = false;
      if (!isSilent) currentToast.success('Drive backup complete.', { id: 'drive-sync' });
    } catch (e: any) {
      console.warn('Drive auto-sync failed:', e);
      if (e.message && (e.message.includes('401') || e.message.includes('403') || e.message.includes('Insufficient Permission'))) {
        localStorage.removeItem('google_drive_access_token');
        currentToast.error('Google Drive session expired. Please re-authorize.');
      }
    } finally {
      syncInProgress.current = false;
      channel.current?.postMessage('SYNC_END');
    }
  }, []);

  // Handle data mutations to trigger debounce
  useEffect(() => {
    if (!user) return;
    
    // Only mark dirty if it's not the initial load of dependencies (e.g. empty arrays)
    dirty.current = true;
    
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    
    // 2 minutes (120000 ms) debounce
    debounceTimer.current = setTimeout(() => {
      if (dirty.current) {
        executeSync();
      }
    }, 120000);
    
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [...triggerDependencies, executeSync, user]);

  // Handle visibility change (tab close / minimize)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && dirty.current) {
        executeSync(true); // silent sync on close
      }
    };
    
    const handleBeforeUnload = () => {
      if (dirty.current) {
        executeSync(true);
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [executeSync]);

  // Initial Sync check on load
  useEffect(() => {
    const token = localStorage.getItem('google_drive_access_token');
    if (user && token && !sessionStorage.getItem('loah_drive_sync_reloaded')) {
      executeSync(true); // silent initial sync
      sessionStorage.setItem('loah_drive_sync_reloaded', 'true');
    } else if (!token) {
      sessionStorage.removeItem('loah_drive_sync_reloaded');
    }
  }, [user, executeSync]);

  return { executeSync, syncInProgress: syncInProgress.current };
};
