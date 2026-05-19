import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail } from 'firebase/auth';
import { auth, googleProvider } from '../../config/firebase';
import { Brain, Lock, Mail, ChevronRight, Sparkles } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const translateError = (code: string): string => {
    switch (code) {
      case 'auth/email-already-in-use':
        return 'That email already has an account. Try signing in.';
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect password or email. Try again or reset it below.';
      case 'auth/user-not-found':
        return 'No account found with that email.';
      case 'auth/weak-password':
        return 'Password must be at least 8 characters.';
      case 'auth/network-request-failed':
        return 'No internet connection. Check your network.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      default:
        return 'An error occurred. Please try again.';
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
        // Display name can be set on the profile doc or Firebase User later
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error('Email Auth Error:', err);
      setErrorMsg(translateError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      setErrorMsg(translateError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email) {
      setErrorMsg('Enter your email address first so we can send a reset link.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setInfoMsg('Password reset link sent to your email.');
    } catch (err: any) {
      console.error('Reset Password Error:', err);
      setErrorMsg(translateError(err.code));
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
        <div className="w-full max-w-md bg-white rounded-loah-xl border border-[#E5E7EB] shadow-lg p-8 space-y-6 animate-fade-in">
          {/* Mobile Header */}
          <div className="lg:hidden flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-loah bg-[#5FA8A3] flex items-center justify-center shadow-md">
              <span className="text-2xl font-black text-white">L</span>
            </div>
            <h2 className="text-2xl font-black text-[#2F4858]">LOAH</h2>
            <p className="text-sm text-gray-500">Your brain finally has a home.</p>
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h3 className="text-2xl font-bold text-[#2F4858]">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h3>
            <p className="text-sm text-gray-500">
              {isSignUp ? 'Start organizing your mind in 30 seconds.' : 'Let’s pick up where you left off.'}
            </p>
          </div>

          {/* Sign In / Sign Up Toggles */}
          <div className="flex bg-[#F5F7F6] p-1.5 rounded-loah border border-[#E5E7EB]">
            <button
              onClick={() => { setIsSignUp(false); setErrorMsg(null); setInfoMsg(null); }}
              className={`flex-1 text-center py-2 text-sm font-semibold rounded-loah transition-all duration-150 ${!isSignUp ? 'bg-white text-[#2F4858] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsSignUp(true); setErrorMsg(null); setInfoMsg(null); }}
              className={`flex-1 text-center py-2 text-sm font-semibold rounded-loah transition-all duration-150 ${isSignUp ? 'bg-white text-[#2F4858] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Create Account
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm font-medium rounded-loah animate-fade-in">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="p-3.5 bg-[#DDEBE8] border border-[#5FA8A3] text-[#2F4858] text-sm font-medium rounded-loah animate-fade-in">
                {infoMsg}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah pl-11 pr-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#5FA8A3] focus:ring-2 focus:ring-[#5FA8A3]/20 transition-all duration-150"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Password</label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-semibold text-[#5FA8A3] hover:underline"
                    disabled={loading}
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah pl-11 pr-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#5FA8A3] focus:ring-2 focus:ring-[#5FA8A3]/20 transition-all duration-150"
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#2F4858] text-white rounded-loah py-3.5 text-sm font-semibold hover:bg-[#5FA8A3] hover:shadow-md active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <>
                  <span>{isSignUp ? 'Create System Account' : 'Sign In to Dashboard'}</span>
                  <ChevronRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* OAuth Divider */}
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <span className="relative bg-white px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Or continue with</span>
          </div>

          {/* OAuth Buttons */}
          <button
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full bg-[#F5F7F6] border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[#2F4858] rounded-loah py-3 text-sm font-semibold flex items-center justify-center gap-3 transition-all duration-150 active:scale-95 disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.2-5.136 4.2A5.76 5.76 0 0 1 8.16 12.84a5.76 5.76 0 0 1 5.831-5.76c1.624 0 3.097.625 4.2 1.636l3.057-3.057C19.347 3.84 16.1 2.4 12.24 2.4 6.7 2.4 2.4 6.7 2.4 12.24s4.3 9.84 9.84 9.84c5.96 0 10.23-4.2 10.23-10.23 0-.612-.05-1.2-.143-1.785H12.24z"
              />
            </svg>
            <span>Google Account</span>
          </button>
        </div>
      </div>
    </div>
  );
};
export default AuthPage;
