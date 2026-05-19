import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider } from '../../config/firebase';
import { Sparkles, Shield, RefreshCw } from 'lucide-react';

interface AuthPageProps {
  onGuestMode?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onGuestMode }) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        localStorage.setItem('google_drive_access_token', token);
        localStorage.setItem('google_drive_token_timestamp', Date.now().toString());
      }
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Authentication window closed. Please try again.');
      } else if (err.code === 'auth/network-request-failed') {
        setErrorMsg('Network error. Check your internet connection.');
      } else {
        setErrorMsg('Failed to authenticate with Google. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F5F7F6] font-sans">
      {/* Left Panel (Desktop Only) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#2F4858] text-white flex-col justify-between p-12 relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#5FA8A3] opacity-10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-[#FF8A5B] opacity-10 blur-3xl" />

        {/* Logo and Wordmark */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-loah bg-[#5FA8A3] flex items-center justify-center shadow-sm">
            <span className="text-xl font-black text-white">L</span>
          </div>
          <span className="text-2xl font-black tracking-wider text-[#5FA8A3]">LOAH</span>
        </div>

        {/* Tagline / Hook */}
        <div className="my-auto relative z-10 max-w-lg space-y-6">
          <h1 className="text-5xl font-black leading-tight text-white">
            Your brain finally <br />
            <span className="text-[#5FA8A3]">has a home.</span>
          </h1>
          <p className="text-lg text-[#7D8A91]">
            LOAH connects your tasks, elastic habits, routines, and brain dumps into an offline-first system designed exactly for how ADHD minds function.
          </p>
        </div>

        {/* ADHD Testimonials */}
        <div className="space-y-6 border-t border-[#7D8A91]/20 pt-8 relative z-10">
          <div className="space-y-4">
            <div className="p-4 rounded-loah bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm italic text-gray-300">"First app that doesn't make me feel stupid for how my brain works."</p>
              <p className="text-xs font-semibold text-[#5FA8A3] mt-2">— A.K., diagnosed at 28</p>
            </div>
            <div className="p-4 rounded-loah bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm italic text-gray-300">"Brain dump to task in one tap. This is everything."</p>
              <p className="text-xs font-semibold text-[#FF8A5B] mt-2">— M.J., self-diagnosed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel (Auth Form) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md bg-white rounded-loah-xl border border-[#E5E7EB] shadow-lg p-8 space-y-8 animate-fade-in text-center flex flex-col items-center">
          {/* LOAH Icon */}
          <div className="flex flex-col items-center space-y-3">
            <div className="w-16 h-16 rounded-loah bg-[#5FA8A3] flex items-center justify-center shadow-lg relative animate-pulse">
              <span className="text-3xl font-black text-white select-none">L</span>
            </div>
            <h2 className="text-3xl font-black text-[#2F4858] tracking-wider">LOAH</h2>
            <p className="text-sm text-gray-500 font-medium">Life Organiser And Healer</p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-bold text-[#2F4858]">Secure Cloud Backup</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto leading-relaxed">
              Sign in with your Google Account to automatically synchronize and securely back up your tasks, habits, and journals directly to your own Google Drive.
            </p>
          </div>

          {errorMsg && (
            <div className="w-full p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm font-medium rounded-loah animate-fade-in">
              {errorMsg}
            </div>
          )}

          {/* Value props in list format */}
          <div className="w-full bg-[#F5F7F6] border border-[#E5E7EB] rounded-loah p-4 space-y-3 text-left">
            <div className="flex items-start gap-3">
              <Shield className="text-[#5FA8A3] mt-0.5" size={16} />
              <div className="text-xs text-[#2F4858]">
                <strong className="font-semibold">Private & Secure:</strong> All data is stored in your personal Google Drive and cloud workspace. We never access your credentials.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RefreshCw className="text-[#FF8A5B] mt-0.5" size={16} />
              <div className="text-xs text-[#2F4858]">
                <strong className="font-semibold">Continuous Local Sync:</strong> Works 100% offline using high-performance local storage, updating silently the moment connection restores.
              </div>
            </div>
          </div>

          {/* Continue with Google button */}
          <button
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] text-base font-semibold py-4 px-6 rounded-loah shadow-md transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.2-5.136 4.2A5.76 5.76 0 0 1 8.16 12.84a5.76 5.76 0 0 1 5.831-5.76c1.624 0 3.097.625 4.2 1.636l3.057-3.057C19.347 3.84 16.1 2.4 12.24 2.4 6.7 2.4 2.4 6.7 2.4 12.24s4.3 9.84 9.84 9.84c5.96 0 10.23-4.2 10.23-10.23 0-.612-.05-1.2-.143-1.785H12.24z" />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          {onGuestMode && (
            <button
              onClick={onGuestMode}
              className="w-full border border-[#E5E7EB] hover:bg-gray-50 text-gray-700 text-base font-semibold py-3.5 px-6 rounded-loah shadow-sm transition-all duration-150 active:scale-95 flex items-center justify-center gap-2 mt-1"
            >
              <span>Try Guest Mode (Offline)</span>
            </button>
          )}

          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
            <Sparkles size={12} className="text-[#5FA8A3]" />
            <span>Fully optimized for guest & cloud use</span>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AuthPage;
