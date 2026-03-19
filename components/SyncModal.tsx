import React, { useState, useEffect } from 'react';
import { X, Cloud, Calendar, Scale } from 'lucide-react';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (weight: number) => void;
  initialWeight: number;
  isSyncing: boolean;
  selectedDate: string;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialWeight,
  isSyncing,
  selectedDate
}) => {
  const [weight, setWeight] = useState(initialWeight.toString());

  useEffect(() => {
    if (isOpen) {
      setWeight(initialWeight.toString());
    }
  }, [isOpen, initialWeight]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-4 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-[2rem] md:rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Cloud size={24} />
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">同步数据</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* Info Box */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-start gap-3">
             <Calendar className="text-blue-500 shrink-0 mt-0.5" size={18} />
             <div className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
                即将同步 <span className="font-bold">{selectedDate}</span> 的数据到总表。
                <br/>
                <span className="opacity-80 text-xs">这将覆盖该日期的历史记录。</span>
             </div>
          </div>

          {/* Weight Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-400">
              <Scale size={16} />
              当日体重 (KG)
            </label>
            <input 
              type="number" 
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full h-14 px-4 bg-zinc-50 dark:bg-zinc-800/50 border-2 border-transparent focus:border-blue-500/20 rounded-xl text-lg font-bold text-slate-800 dark:text-white outline-none transition-all"
            />
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 pt-0 flex gap-4">
          <button 
            onClick={onClose}
            className="flex-1 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            取消
          </button>
          <button 
            onClick={() => onConfirm(parseFloat(weight) || initialWeight)}
            disabled={isSyncing}
            className="flex-1 h-12 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-70 disabled:pointer-events-none flex items-center justify-center gap-2"
          >
            {isSyncing ? '同步中...' : '确认同步'}
          </button>
        </div>
      </div>
    </div>
  );
};
