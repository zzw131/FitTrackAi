import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export type NotificationType = 'success' | 'error';

interface NotificationProps {
  message: string;
  type: NotificationType;
  isVisible: boolean;
  onClose: () => void;
}

export const Notification: React.FC<NotificationProps> = ({ message, type, isVisible, onClose }) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[9999] animate-in slide-in-from-top-4 fade-in duration-300 w-[90%] max-w-sm">
      <div className={`
        relative flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl border
        ${type === 'success' 
          ? 'bg-white/90 dark:bg-zinc-900/90 border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400' 
          : 'bg-white/90 dark:bg-zinc-900/90 border-rose-100 dark:border-rose-900/30 text-rose-600 dark:text-rose-400'}
      `}>
        <div className={`p-1.5 rounded-full shrink-0 ${type === 'success' ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-rose-100 dark:bg-rose-900/30'}`}>
          {type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
        </div>
        
        <p className="flex-1 text-sm font-bold tracking-wide text-slate-800 dark:text-white">
          {message}
        </p>

        <button 
          onClick={onClose}
          className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-slate-400 dark:text-zinc-500"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};