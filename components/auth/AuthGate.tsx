import React, { ReactNode } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { AuthPage } from './AuthPage';

interface AuthGateProps {
  children: ReactNode;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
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

  if (!user) {
    return <AuthPage />;
  }

  return <>{children}</>;
};
export default AuthGate;
