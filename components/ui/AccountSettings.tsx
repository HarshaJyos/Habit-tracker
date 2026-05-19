import React, { useState, useEffect } from 'react';
import { X, User, Sliders, Brain, Download, Trash2, Cloud, RefreshCw } from 'lucide-react';
import { auth } from '../../config/firebase';
import { updateProfile } from 'firebase/auth';

interface AccountSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    displayName: string;
    adhdProfile: string[];
    preferences?: {
      defaultTaskDuration: number;
      weekStartsOn: 'Monday' | 'Sunday';
      timerSound: boolean;
      showCompletedTasks: boolean;
    };
  } | null;
  onUpdateProfile: (updates: { displayName?: string; adhdProfile?: string[]; preferences?: any }) => Promise<void>;
  onExportData: () => void;
  onDeleteAccount: () => void;
  onSyncDrive?: () => Promise<void>;
  onConnectDrive?: () => Promise<void>;
}

export const AccountSettings: React.FC<AccountSettingsProps> = ({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
  onExportData,
  onDeleteAccount,
  onSyncDrive,
  onConnectDrive,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'adhd'>('profile');
  const [displayName, setDisplayName] = useState('');
  
  // Preferences State
  const [defaultTaskDuration, setDefaultTaskDuration] = useState(30);
  const [weekStartsOn, setWeekStartsOn] = useState<'Monday' | 'Sunday'>('Monday');
  const [timerSound, setTimerSound] = useState(true);
  const [showCompletedTasks, setShowCompletedTasks] = useState(true);

  // ADHD Profile State
  const [adhdProfile, setAdhdProfile] = useState<string[]>([]);
  const [syncingDrive, setSyncingDrive] = useState(false);

  const adhdIssues = [
    'Trouble starting tasks',
    'Forgetting what I planned',
    'Ideas I never act on',
    'Routines I can’t maintain',
    'Everything feels urgent',
    'Low energy, high intent'
  ];

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || auth.currentUser?.displayName || '');
      setAdhdProfile(profile.adhdProfile || []);
      if (profile.preferences) {
        setDefaultTaskDuration(profile.preferences.defaultTaskDuration || 30);
        setWeekStartsOn(profile.preferences.weekStartsOn || 'Monday');
        setTimerSound(profile.preferences.timerSound !== false);
        setShowCompletedTasks(profile.preferences.showCompletedTasks !== false);
      }
    }
  }, [profile, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveProfile = async () => {
    try {
      const user = auth.currentUser;
      if (user && displayName !== user.displayName) {
        await updateProfile(user, { displayName });
      }

      await onUpdateProfile({
        displayName,
        adhdProfile,
        preferences: {
          defaultTaskDuration,
          weekStartsOn,
          timerSound,
          showCompletedTasks,
        },
      });
      onClose();
    } catch (e) {
      console.error('Failed to save profile settings:', e);
    }
  };

  const handleToggleAdhdChip = (chip: string) => {
    setAdhdProfile((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const triggerDriveSync = async () => {
    if (!onSyncDrive) return;
    setSyncingDrive(true);
    try {
      await onSyncDrive();
    } catch (e) {
      console.error(e);
    } finally {
      setSyncingDrive(false);
    }
  };

  const hasDriveToken = !!localStorage.getItem('google_drive_access_token');

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-loah-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-slide-up border border-gray-100">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#2F4858]">Account Settings</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-[#2F4858] transition-all p-1 active:scale-95"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Headers */}
        <div className="flex border-b border-gray-100 bg-gray-50 px-4">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'profile'
                ? 'border-[#5FA8A3] text-[#2F4858]'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <User size={16} />
            <span>Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'preferences'
                ? 'border-[#5FA8A3] text-[#2F4858]'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Sliders size={16} />
            <span>Preferences</span>
          </button>
          <button
            onClick={() => setActiveTab('adhd')}
            className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'adhd'
                ? 'border-[#5FA8A3] text-[#2F4858]'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Brain size={16} />
            <span>ADHD Triggers</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* TAB 1: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-[#5FA8A3] focus:ring-2 focus:ring-[#5FA8A3]/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Email Address (Read-only)</label>
                <input
                  type="email"
                  value={auth.currentUser?.email || ''}
                  disabled
                  className="w-full bg-gray-100 border border-[#E5E7EB] rounded-loah px-4 py-3 text-sm text-gray-500 cursor-not-allowed"
                />
              </div>

              {/* Google Drive Integration Panel */}
              <div className="bg-[#F5F7F6] border border-[#E5E7EB] rounded-loah p-4 space-y-3.5 mt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cloud className="text-[#5FA8A3]" size={18} />
                    <span className="text-sm font-bold text-[#2F4858]">Google Drive Sync</span>
                  </div>
                  {hasDriveToken ? (
                    <span className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-2 py-0.5 rounded-full text-xs font-bold">
                      Connected
                    </span>
                  ) : (
                    <span className="bg-amber-50 border border-amber-200 text-amber-600 px-2 py-0.5 rounded-full text-xs font-bold">
                      Not Connected
                    </span>
                  )}
                </div>
                
                <p className="text-xs text-gray-500 leading-relaxed">
                  Automatically syncs your task sheets, journals, and dashboard configurations into your own Google Drive.
                </p>

                {hasDriveToken ? (
                  onSyncDrive && (
                    <button
                      onClick={triggerDriveSync}
                      disabled={syncingDrive}
                      className="w-full flex items-center justify-center gap-2 bg-[#2F4858] text-white hover:bg-[#5FA8A3] disabled:bg-gray-200 disabled:text-gray-400 py-2.5 rounded-loah text-sm font-semibold transition-all duration-150 active:scale-95"
                    >
                      <RefreshCw size={14} className={syncingDrive ? 'animate-spin' : ''} />
                      <span>{syncingDrive ? 'Syncing...' : 'Sync with Google Drive now'}</span>
                    </button>
                  )
                ) : (
                  onConnectDrive && (
                    <button
                      onClick={async () => {
                        setSyncingDrive(true);
                        try {
                          await onConnectDrive();
                        } finally {
                          setSyncingDrive(false);
                        }
                      }}
                      disabled={syncingDrive}
                      className="w-full flex items-center justify-center gap-2 bg-[#5FA8A3] text-white hover:bg-[#2F4858] py-2.5 rounded-loah text-sm font-semibold transition-all duration-150 active:scale-95"
                    >
                      <Cloud size={14} />
                      <span>Connect Google Drive now</span>
                    </button>
                  )
                )}
              </div>

              <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={onExportData}
                  className="flex-1 flex items-center justify-center gap-2 border border-[#E5E7EB] hover:bg-gray-50 text-gray-700 py-3 rounded-loah text-sm font-semibold transition-all duration-150 active:scale-95"
                >
                  <Download size={16} />
                  <span>Export Backup (JSON)</span>
                </button>
                <button
                  onClick={onDeleteAccount}
                  className="flex-1 flex items-center justify-center gap-2 border border-red-200 hover:bg-red-50 text-red-600 py-3 rounded-loah text-sm font-semibold transition-all duration-150 active:scale-95"
                >
                  <Trash2 size={16} />
                  <span>Delete my Account</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PREFERENCES */}
          {activeTab === 'preferences' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">Default Task Duration</label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 30, 45, 60].map((dur) => (
                    <button
                      key={dur}
                      onClick={() => setDefaultTaskDuration(dur)}
                      className={`py-2 rounded-loah text-sm font-semibold border transition-all ${
                        defaultTaskDuration === dur
                          ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858]'
                          : 'border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {dur}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">Week Starts On</label>
                <div className="flex gap-2">
                  {['Sunday', 'Monday'].map((day) => (
                    <button
                      key={day}
                      onClick={() => setWeekStartsOn(day as any)}
                      className={`flex-1 py-2 rounded-loah text-sm font-semibold border transition-all ${
                        weekStartsOn === day
                          ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858]'
                          : 'border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <label className="flex items-center justify-between p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah cursor-pointer select-none">
                  <span className="text-sm font-semibold text-gray-700">Timer Sound Effects</span>
                  <input
                    type="checkbox"
                    checked={timerSound}
                    onChange={(e) => setTimerSound(e.target.checked)}
                    className="w-4 h-4 text-[#5FA8A3] focus:ring-[#5FA8A3] border-gray-300 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah cursor-pointer select-none">
                  <span className="text-sm font-semibold text-gray-700">Show Completed Tasks</span>
                  <input
                    type="checkbox"
                    checked={showCompletedTasks}
                    onChange={(e) => setShowCompletedTasks(e.target.checked)}
                    className="w-4 h-4 text-[#5FA8A3] focus:ring-[#5FA8A3] border-gray-300 rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 3: ADHD PROFILE */}
          {activeTab === 'adhd' && (
            <div className="space-y-4">
              <span className="text-xs text-gray-500 block leading-relaxed">
                Updating these switches customizes your Daily Prompt bubbles displayed within the Journal Module.
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {adhdIssues.map((issue) => {
                  const isSelected = adhdProfile.includes(issue);
                  return (
                    <button
                      key={issue}
                      onClick={() => handleToggleAdhdChip(issue)}
                      className={`text-left p-3 rounded-loah border text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                        isSelected
                          ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858]'
                          : 'border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{issue}</span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#5FA8A3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 rounded-loah px-4 py-2 text-sm font-semibold transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveProfile}
            className="bg-[#2F4858] hover:bg-[#5FA8A3] text-white rounded-loah px-5 py-2 text-sm font-semibold transition-all active:scale-95 shadow-sm"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
export default AccountSettings;
