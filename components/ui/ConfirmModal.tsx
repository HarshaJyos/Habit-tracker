import React, { useEffect } from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  let confirmBtnClass = '';
  switch (variant) {
    case 'danger':
      confirmBtnClass = 'bg-red-600 hover:bg-red-700 text-white rounded-loah';
      break;
    case 'warning':
      confirmBtnClass = 'bg-[#FF8A5B] hover:bg-[#FF8A5B]/90 text-white rounded-loah';
      break;
    case 'info':
    default:
      confirmBtnClass = 'bg-[#2F4858] hover:bg-[#5FA8A3] text-white rounded-loah';
      break;
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-loah-xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-slide-up">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#2F4858]">{title}</h2>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-6 overflow-y-auto">
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{message}</p>
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] bg-[#F5F7F6] flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="text-gray-500 hover:text-[#2F4858] hover:bg-white border border-gray-200 rounded-loah px-4 py-2 text-sm font-semibold transition-all duration-150 active:scale-95"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-5 py-2 text-sm font-semibold transition-all duration-150 active:scale-95 ${confirmBtnClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
