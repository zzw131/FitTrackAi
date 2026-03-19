import React, { useState, useEffect } from 'react';
import { X, TrendingUp, Target, Save, ChevronDown } from 'lucide-react';
import { UserProfile, Goal } from '../types';

interface PlanSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onUpdate: (newProfile: UserProfile) => void;
}

export const PlanSettingsModal: React.FC<PlanSettingsModalProps> = ({ isOpen, onClose, userProfile, onUpdate }) => {
  const [localGoal, setLocalGoal] = useState<Goal>(Goal.LOSE_WEIGHT);

  useEffect(() => {
    if (isOpen) {
      setLocalGoal(userProfile.goal);
    }
  }, [isOpen, userProfile]);

  const handleSave = () => {
    // 仅更新目标策略，其余由 Tracker 的动态计算接管
    onUpdate({
      ...userProfile,
      goal: localGoal,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-t-[2rem] md:rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Target className="text-blue-600" size={24} /> 策略调整
            </h3>
            <button onClick={onClose} className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 transition-colors">
                <X size={20} className="text-slate-500 dark:text-zinc-400"/>
            </button>
        </div>

        {/* Content */}
        <div className="p-8">
            <div className="mb-8">
                <label className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-4 block">
                    当前阶段目标
                </label>
                
                <div className="space-y-3">
                    {[
                        { val: Goal.LOSE_WEIGHT, icon: '🔥', label: '减脂 (Deficit)', desc: '摄入 = TDEE x 0.85' },
                        { val: Goal.MAINTAIN, icon: '⚖️', label: '保持 (Maintain)', desc: '摄入 = TDEE x 1.00' },
                        { val: Goal.GAIN_MUSCLE, icon: '💪', label: '增肌 (Surplus)', desc: '摄入 = TDEE x 1.10' }
                    ].map((opt) => (
                        <button
                            key={opt.val}
                            onClick={() => setLocalGoal(opt.val)}
                            className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left ${
                                localGoal === opt.val 
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                                : 'border-zinc-100 dark:border-zinc-800 hover:border-blue-200 dark:hover:border-blue-800 bg-white dark:bg-zinc-800/50'
                            }`}
                        >
                            <span className="text-2xl">{opt.icon}</span>
                            <div>
                                <div className={`font-bold ${localGoal === opt.val ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-zinc-300'}`}>
                                    {opt.label}
                                </div>
                                <div className="text-xs text-slate-400 mt-0.5 font-mono">
                                    {opt.desc}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            <button onClick={handleSave} className="w-full py-4 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold rounded-2xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                 <Save size={18} /> 更新策略
            </button>
        </div>
      </div>
    </div>
  );
};