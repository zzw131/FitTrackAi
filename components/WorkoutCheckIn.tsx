// ——————————————————————————————————————————————————————————————————————
// ——— WorkoutCheckIn.tsx (Merged & Optimized: Restore & Smooth Scrolling) ———
// ——————————————————————————————————————————————————————————————————————

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Check, Dumbbell, Activity, Coffee, CloudUpload, ChevronDown, ChevronLeft } from 'lucide-react';

export type ActivityType = 'Rest' | 'Strength' | 'Cardio';

// Restored Data Constants for Subtypes
const STRENGTH_OPTIONS = ['胸部', '背部', '腿部', '肩部', '手臂', '核心'];
const CARDIO_OPTIONS = ['爬坡', '跑步', '走路', '骑行', '椭圆机', 'HIIT'];
const durationPresets = [30, 45, 60, 90];

interface WorkoutCheckInProps {
  selectedActivities: ActivityType[];
  strengthSubtypes: string[];
  cardioSubtypes: string[];
  duration: number;
  toggleActivity: (type: ActivityType) => void;
  toggleSubtype: (category: 'Strength' | 'Cardio', subtype: string) => void;
  setDuration: (duration: number) => void;
  onSync: () => void;
  onOpen?: () => void;
}

export const WorkoutCheckIn: React.FC<WorkoutCheckInProps> = ({
  selectedActivities,
  strengthSubtypes,
  cardioSubtypes,
  duration,
  toggleActivity,
  toggleSubtype,
  setDuration,
  onSync,
  onOpen,
}) => {
  // ——— Local UI States (Separated from Tracker.tsx) ———
  const [showActivityPanel, setShowActivityPanel] = useState(false);
  const [showDurationPopup, setShowDurationPopup] = useState(false); // Restored toggle for the dropdown detail panel
  const [isSyncingInternal, setIsSyncingInternal] = useState(false); // Independent syncing animation state
  const [isSuccess, setIsSuccess] = useState(false); // Success state for sync
  const [isHovered, setIsHovered] = useState(false);
  const durationRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Auto-expand detail panel when Strength or Cardio is selected and panel is open
  useEffect(() => {
    if (showActivityPanel && (selectedActivities.includes('Strength') || selectedActivities.includes('Cardio'))) {
      setShowDurationPopup(true);
    }
  }, [showActivityPanel]);

  const isDropdownOpen = (selectedActivities.includes('Strength') || selectedActivities.includes('Cardio')) && showDurationPopup && showActivityPanel;

  // Bridge current handlers and restore dropdown logic
  const handleSyncClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSyncingInternal(true);
    try {
      await onSync();
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setShowActivityPanel(false);
        setShowDurationPopup(false); 
      }, 1500);
    } catch (e) {
      console.error("Sync failed, keeping panel open.");
    } finally {
      setIsSyncingInternal(false);
    }
  };

  // RESTORED handler: Open duration/subtype panel when Strength or Cardio is clicked
  const handleMainActivityClick = (type: ActivityType) => {
    if (!showActivityPanel) return; // Ignore if collapsed

    if (type === 'Rest') {
      toggleActivity('Rest');
      setShowDurationPopup(false); // Rest closes detail panel
      return;
    }
    
    // Toggle detailed duration popup for Strength/Cardio
    if (type === 'Strength' || type === 'Cardio') {
        // If clicking a new detailed activity, ensure detail panel is open
        if (!selectedActivities.includes(type)) setShowDurationPopup(true);
        // If unclicking the only detailed activity, close detail panel
        else if (selectedActivities.filter(a => a !== 'Rest').length === 1) setShowDurationPopup(false);

        toggleActivity(type);
    }
  };

  const handleOpenPanel = () => {
    if (!showActivityPanel) {
      setShowActivityPanel(true);
      onOpen?.();
    }
  };

  return (
      <div 
          className={`fixed right-0 z-50 flex justify-end shadow-none transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] 
            ${(!showActivityPanel && !isHovered) ? 'translate-x-[calc(100%-28px)]' : 'translate-x-[-16px] md:translate-x-[-24px]'}
            top-36 md:top-24`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
      >
          {/* Morphing Container (Turn 19 morph logic) */}
          <div className={`relative z-20 flex flex-col transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-none bg-white dark:bg-zinc-900 border-2 ${showActivityPanel ? `w-[300px] md:w-[380px] h-[140px] md:h-[160px] translate-y-0 border-transparent ${isDropdownOpen ? 'rounded-t-[32px] rounded-b-none' : 'rounded-[32px]'}` : 'w-[90px] md:w-[110px] h-[48px] md:h-[56px] rounded-full cursor-pointer hover:scale-105 active:scale-95 translate-y-0 border-slate-900 dark:border-white'}`}
               onClick={handleOpenPanel}>
               
               {/* Inner Clipping Container (Keeps Header clean) */}
               <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                   {/* Collapsed Button Content */}
                   <div className={`absolute inset-0 flex items-center transition-all duration-300 bg-slate-900 dark:bg-white text-white dark:text-slate-900 ${showActivityPanel ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                       {!isHovered && !showActivityPanel ? (
                           <div className="w-7 md:w-8 flex items-center justify-center">
                               <ChevronLeft size={16} className="md:w-5 md:h-5 text-white dark:text-slate-900" />
                           </div>
                       ) : (
                           <div className="flex-1 flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 whitespace-nowrap">
                               {isSyncingInternal && !showActivityPanel ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} strokeWidth={2.5} className="md:w-5 md:h-5" />}
                               <span className="font-bold text-sm md:text-base">打卡</span>
                           </div>
                       )}
                   </div>

                   {/* Expanded Panel Content (Header Part) */}
                   <div className={`absolute inset-0 flex transition-opacity duration-300 delay-100 ${showActivityPanel ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                       {/* Left Content */}
                       <div className="flex-1 p-3 md:p-4 flex flex-col justify-between overflow-y-auto shadow-none">
                           {/* Header: Title */}
                           <div className="flex items-center justify-between">
                               <h4 className="text-xs md:text-sm font-black text-slate-900 dark:text-white">今日运动</h4>
                               <div className="flex items-center gap-1.5 md:gap-2">
                                   <span className="text-[9px] md:text-[10px] font-bold px-1.5 md:px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500">
                                       {selectedActivities.length > 0 ? selectedActivities.map(a => a === 'Strength' ? '力量' : a === 'Cardio' ? '有氧' : '休息').join(' + ') : '未开始'}
                                   </span>
                               </div>
                           </div>

                           {/* Controls Row (Blue Selection) */}
                           <div className="flex items-center gap-1.5 md:gap-2" ref={durationRef}>
                               <button onClick={(e) => { e.stopPropagation(); handleMainActivityClick('Strength'); }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Strength') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-none' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Dumbbell size={16} className="md:w-5 md:h-5" />
                                   <div className="flex items-center gap-0.5">
                                       力量
                                       <ChevronDown size={10} className={`transition-transform ${showDurationPopup && selectedActivities.includes('Strength') ? 'rotate-180' : ''}`} />
                                   </div>
                               </button>
                               <button onClick={(e) => { e.stopPropagation(); handleMainActivityClick('Cardio'); }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Cardio') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-none' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Activity size={16} className="md:w-5 md:h-5" />
                                   <div className="flex items-center gap-0.5">
                                       有氧
                                       <ChevronDown size={10} className={`transition-transform ${showDurationPopup && selectedActivities.includes('Cardio') ? 'rotate-180' : ''}`} />
                                   </div>
                               </button>
                               <button onClick={(e) => { e.stopPropagation(); handleMainActivityClick('Rest'); }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Rest') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-none' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Coffee size={16} className="md:w-5 md:h-5" />
                                   <span>休息</span>
                               </button>
                           </div>
                       </div>

                       {/* Right Sync Button (Black) */}
                       <button 
                           onClick={handleSyncClick}
                           disabled={isSyncingInternal || isSuccess}
                           className={`w-[70px] md:w-[80px] h-full flex flex-col items-center justify-center gap-1 md:gap-1.5 shrink-0 transition-colors disabled:opacity-100 shadow-none border-none ${isSuccess ? 'bg-emerald-500 text-white' : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-100'}`}
                       >
                           {isSyncingInternal ? <Loader2 className="animate-spin md:w-5 md:h-5" size={18}/> : isSuccess ? <Check size={18} className="md:w-5 md:h-5" /> : <CloudUpload size={18} className="md:w-5 md:h-5" />}
                           <span className="text-xs md:text-sm font-bold">{isSyncingInternal ? '打卡中' : isSuccess ? '打卡成功' : '确认打卡'}</span>
                       </button>
                   </div>
               </div>

              {/* MERGED: Upward Overlay Expansion Panel with Restored Logic & Scrolling */}
              <AnimatePresence mode="wait">
                {isDropdownOpen && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, y: 0 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0, y: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      className="absolute top-full left-[-2px] w-[300px] md:w-[380px] bg-gradient-to-br from-white to-gray-50 dark:from-zinc-900 dark:to-zinc-800/80 rounded-b-[32px] shadow-xl dark:shadow-black/40 origin-top z-10 overflow-hidden"
                    >
                      <div>
                        <div className="max-h-[40vh] md:max-h-[50vh] overflow-y-auto relative [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-zinc-700 [&::-webkit-scrollbar-thumb]:rounded-full">
                        {/* Sticky Header */}
                        <div className="sticky top-0 z-20 flex justify-between items-center px-5 md:px-6 py-4 md:py-5 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-gray-100 dark:border-zinc-800">
                          <span className="text-xs md:text-sm font-bold text-slate-400">运动时长调整</span>
                          <span className="text-base md:text-lg font-black text-blue-600 dark:text-blue-400 tabular-nums">{duration} min</span>
                        </div>
                        
                        <div className="p-5 md:p-6 pt-4 md:pt-6 pb-8">
                    {/* 1. Duration Section (Blue selected) */}
                    <input 
                      type="range" 
                      min="15" max="180" step="15" 
                      value={duration} onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full h-2 md:h-3 bg-zinc-100 dark:bg-zinc-800 rounded-full appearance-none cursor-pointer accent-blue-600 mb-6 md:mb-8"
                    />
                    <div className="grid grid-cols-4 gap-3 md:gap-4 mb-6">
                      {durationPresets.map(m => (
                        <button 
                          key={m} 
                          onClick={() => setDuration(m)}
                          className={`py-2 md:py-3 rounded-2xl text-xs md:text-sm font-bold border transition-colors tabular-nums ${
                            duration === m 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-none' 
                            : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    {/* 2. Strength Options (Blue selected) */}
                    {selectedActivities.includes('Strength') && (
                      <div className="mb-4 pt-4 md:pt-6 border-t border-gray-100 dark:border-zinc-800">
                        <span className="text-xs md:text-sm font-bold text-slate-400 block mb-3 md:mb-4">力量训练部位</span>
                        <div className="flex flex-wrap gap-2 md:gap-3">
                          {STRENGTH_OPTIONS.map(opt => (
                            <button
                              key={opt}
                              onClick={() => toggleSubtype('Strength', opt)}
                              className={`px-3 md:px-4 py-1.5 md:py-2 rounded-2xl text-xs md:text-sm font-bold border transition-all flex items-center gap-1.5 md:gap-2 ${
                                strengthSubtypes.includes(opt)
                                ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 shadow-none'
                                : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                              }`}
                            >
                              {opt}
                              {strengthSubtypes.includes(opt) && <Check size={12} className="md:w-3.5 md:h-3.5" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Cardio Options (Blue selected) */}
                    {selectedActivities.includes('Cardio') && (
                      <div className="mb-2 pt-4 md:pt-6 border-t border-gray-100 dark:border-zinc-800">
                        <span className="text-xs md:text-sm font-bold text-slate-400 block mb-3 md:mb-4">有氧训练项目</span>
                        <div className="flex flex-wrap gap-2 md:gap-3">
                          {CARDIO_OPTIONS.map(opt => (
                            <button
                              key={opt}
                              onClick={() => toggleSubtype('Cardio', opt)}
                              className={`px-3 md:px-4 py-1.5 md:py-2 rounded-2xl text-xs md:text-sm font-bold border transition-all flex items-center gap-1.5 md:gap-2 ${
                                cardioSubtypes.includes(opt)
                                ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 shadow-none'
                                : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                              }`}
                            >
                              {opt}
                              {cardioSubtypes.includes(opt) && <Check size={12} className="md:w-3.5 md:h-3.5" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                        </div>
                        {/* Bottom Padding for Scroll */}
                        <div className="h-4"></div>
                  </div>
                </div>
                </motion.div>
            )}
          </AnimatePresence>
          </div>
      </div>
  );
};

