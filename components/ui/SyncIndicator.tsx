import React from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

interface SyncIndicatorProps {
  isSyncing?: boolean;
  pendingWrites?: number;
}

export const SyncIndicator: React.FC<SyncIndicatorProps> = ({ isSyncing = false, pendingWrites = 0 }) => {
  const isOnline = useOnlineStatus();

  if (!isOnline) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-red-500 bg-red-50 border border-red-200">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span>Offline{pendingWrites > 0 ? ` — ${pendingWrites} change${pendingWrites > 1 ? 's' : ''} queued` : ' — changes saved locally'}</span>
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-amber-500 bg-amber-50 border border-amber-200">
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
        <span>Saving...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-emerald-500 bg-emerald-50 border border-emerald-200">
      <span className="w-2 h-2 rounded-full bg-emerald-500" />
      <span>Synced</span>
    </div>
  );
};
export default SyncIndicator;
