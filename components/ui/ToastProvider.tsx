import React, { createContext, useState, useCallback, ReactNode } from 'react';
import { X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
  };
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => {
      // Limit to 3 toasts stacked
      const updated = [...prev, { id, message, type }];
      if (updated.length > 3) {
        return updated.slice(updated.length - 3);
      }
      return updated;
    });

    // Auto dismiss after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((msg: string) => addToast(msg, 'success'), [addToast]);
  const error = useCallback((msg: string) => addToast(msg, 'error'), [addToast]);
  const warning = useCallback((msg: string) => addToast(msg, 'warning'), [addToast]);
  const info = useCallback((msg: string) => addToast(msg, 'info'), [addToast]);

  return (
    <ToastContext.Provider value={{ toast: { success, error, warning, info } }}>
      {children}
      
      {/* Toast Stack Container */}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full px-4 md:px-0 pointer-events-none select-none md:bottom-6 md:right-6 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0">
        {toasts.map((t) => {
          let styleClasses = '';
          switch (t.type) {
            case 'success':
              styleClasses = 'bg-[#2F4858] text-white border-l-4 border-emerald-400 shadow-md';
              break;
            case 'error':
              styleClasses = 'bg-red-50 text-red-800 border-l-4 border-red-500 shadow-md';
              break;
            case 'warning':
              styleClasses = 'bg-amber-50 text-amber-800 border-l-4 border-amber-400 shadow-md';
              break;
            case 'info':
              styleClasses = 'bg-[#DDEBE8] text-[#2F4858] border-l-4 border-[#5FA8A3] shadow-md';
              break;
          }

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between p-4 rounded-loah animate-fade-in ${styleClasses} transition-all duration-300`}
            >
              <span className="text-sm font-semibold pr-2">{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                className="text-current hover:opacity-80 active:scale-95 transition-all p-1"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
