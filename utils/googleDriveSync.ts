const DRIVE_FILE_NAME = "loah_backup.json";

interface BackupData {
  tasks?: any[];
  routines?: any[];
  journal?: any[];
  notes?: any[];
  dumps?: any[];
  projects?: any[];
  habits?: any[];
  sessions?: any[];
  pausedRoutines?: any[];
}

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

// Helper to load list from localStorage
const loadLocal = (key: string): any[] => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

// Helper to save list to localStorage
const saveLocal = (key: string, data: any[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Failed to save local state for ${key}`, e);
  }
};

// 2-way merge logic based on updatedAt timestamp
const mergeLists = (local: any[], remote: any[]): any[] => {
  const mergedMap = new Map<string, any>();
  local.forEach(item => mergedMap.set(item.id, item));
  remote.forEach(remoteItem => {
    const localItem = mergedMap.get(remoteItem.id);
    if (!localItem || (remoteItem.updatedAt || 0) > (localItem.updatedAt || 0)) {
      mergedMap.set(remoteItem.id, remoteItem);
    }
  });
  return Array.from(mergedMap.values());
};

export async function searchBackupFile(token: string): Promise<string | null> {
  const url = `https://www.googleapis.com/drive/v3/files?q=name='${DRIVE_FILE_NAME}'+and+trashed=false&fields=files(id,name)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`Google Drive API error: ${res.statusText}`);
  }
  const result = await res.json();
  if (result.files && result.files.length > 0) {
    return result.files[0].id;
  }
  return null;
}

export async function downloadBackup(token: string, fileId: string): Promise<BackupData> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`Download failed: ${res.statusText}`);
  }
  return await res.json();
}

export async function createBackup(token: string, data: BackupData): Promise<string> {
  const metadata = {
    name: DRIVE_FILE_NAME,
    mimeType: "application/json"
  };
  
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));

  const url = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id";
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form
  });
  if (!res.ok) {
    throw new Error(`Failed to create backup: ${res.statusText}`);
  }
  const result = await res.json();
  return result.id;
}

export async function updateBackup(token: string, fileId: string, data: BackupData): Promise<void> {
  const url = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data, null, 2)
  });
  if (!res.ok) {
    throw new Error(`Failed to update backup: ${res.statusText}`);
  }
}

/**
 * Triggers the automatic two-way merge and upload process.
 */
export async function syncGoogleDriveBackup(token: string): Promise<BackupData> {
  // 1. Gather all current local storage data
  const currentLocal: BackupData = {
    tasks: loadLocal(LOCAL_STORAGE_KEYS.tasks),
    routines: loadLocal(LOCAL_STORAGE_KEYS.routines),
    journal: loadLocal(LOCAL_STORAGE_KEYS.journal),
    notes: loadLocal(LOCAL_STORAGE_KEYS.notes),
    dumps: loadLocal(LOCAL_STORAGE_KEYS.dumps),
    projects: loadLocal(LOCAL_STORAGE_KEYS.projects),
    habits: loadLocal(LOCAL_STORAGE_KEYS.habits),
    sessions: loadLocal(LOCAL_STORAGE_KEYS.sessions),
    pausedRoutines: loadLocal(LOCAL_STORAGE_KEYS.pausedRoutines),
  };

  // 2. Search for backup file in Drive
  const fileId = await searchBackupFile(token);

  if (fileId) {
    // 3. Download, merge, and save back to both local storage and Google Drive
    const remoteData = await downloadBackup(token, fileId);
    
    const mergedData: BackupData = {
      tasks: mergeLists(currentLocal.tasks || [], remoteData.tasks || []),
      routines: mergeLists(currentLocal.routines || [], remoteData.routines || []),
      journal: mergeLists(currentLocal.journal || [], remoteData.journal || []),
      notes: mergeLists(currentLocal.notes || [], remoteData.notes || []),
      dumps: mergeLists(currentLocal.dumps || [], remoteData.dumps || []),
      projects: mergeLists(currentLocal.projects || [], remoteData.projects || []),
      habits: mergeLists(currentLocal.habits || [], remoteData.habits || []),
      sessions: mergeLists(currentLocal.sessions || [], remoteData.sessions || []),
      pausedRoutines: mergeLists(currentLocal.pausedRoutines || [], remoteData.pausedRoutines || []),
    };

    // Save to local storage namespaces
    saveLocal(LOCAL_STORAGE_KEYS.tasks, mergedData.tasks || []);
    saveLocal(LOCAL_STORAGE_KEYS.routines, mergedData.routines || []);
    saveLocal(LOCAL_STORAGE_KEYS.journal, mergedData.journal || []);
    saveLocal(LOCAL_STORAGE_KEYS.notes, mergedData.notes || []);
    saveLocal(LOCAL_STORAGE_KEYS.dumps, mergedData.dumps || []);
    saveLocal(LOCAL_STORAGE_KEYS.projects, mergedData.projects || []);
    saveLocal(LOCAL_STORAGE_KEYS.habits, mergedData.habits || []);
    saveLocal(LOCAL_STORAGE_KEYS.sessions, mergedData.sessions || []);
    saveLocal(LOCAL_STORAGE_KEYS.pausedRoutines, mergedData.pausedRoutines || []);

    // Upload combined backup back to Drive
    await updateBackup(token, fileId, mergedData);
    return mergedData;
  } else {
    // 4. Create new backup file in Google Drive containing the local data
    await createBackup(token, currentLocal);
    return currentLocal;
  }
}
