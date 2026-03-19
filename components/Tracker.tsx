import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, Loader2, Flame, Zap, Activity, Droplets, Sprout, Trash2, 
  Image as ImageIcon, X, Dumbbell,
  CloudUpload, Table2, Utensils, Minus, Coffee,
  Camera, Edit, Footprints, ChevronRight, HelpCircle,
  Clock, ChevronDown, Download, Check, Calendar
} from 'lucide-react';
import { UserProfile, FoodItem, Gender, Goal, WeeklySchedule } from '../types';
import { analyzeFoodText, analyzeFoodImage, getFoodRecommendation } from '../services/geminiService';
import { addFoodDetail, getFoodDetails, syncDailySummary, getDailySummary, updateUserProfile, clearFoodDetails, syncTrainingStatus } from '../services/apiService';
import { generateCSVAndDownload } from '../services/syncService';
import DataView from './DataView';
import { Notification, NotificationType } from './Notification';
import { PlanSettingsModal } from './PlanSettingsModal';
import { UserProfileModal } from './UserProfileModal';

interface TrackerProps {
  isGuest: boolean;
  userProfile: UserProfile;
  foodLog: FoodItem[];
  onUpdateProfile: (p: UserProfile) => void; 
  onAddFood: (item: FoodItem) => void;
  onRemoveFood: (id: string) => void;
  onClearLog: () => void;
  onLogout: () => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  totalRecordDays?: number;
}

type ActivityType = 'Rest' | 'Strength' | 'Cardio';

// --- Constants for Sub-Activities ---
const STRENGTH_OPTIONS = ['胸部', '背部', '腿部', '肩部', '手臂', '核心'];
const CARDIO_OPTIONS = ['爬坡', '跑步', '走路', '骑行', '椭圆机', 'HIIT'];

// --- Helper: SVG Arc Calculation ---
const polarToCartesian = (cx: number, cy: number, r: number, angleInDegrees: number) => {
  const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
  return {
    x: cx + (r * Math.cos(angleInRadians)),
    y: cy + (r * Math.sin(angleInRadians))
  };
};

const describeArc = (x: number, y: number, r: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(x, y, r, endAngle);
  const end = polarToCartesian(x, y, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M", start.x, start.y, 
    "A", r, r, 0, largeArcFlag, 0, end.x, end.y
  ].join(" ");
};

// --- 组件：宏量营养素圆环 (1:1 还原参考图 - 放大版) ---
const MacroRingChart = ({ 
    protein, carbs, fat, fiber, totalCalories 
}: { 
    protein: number, carbs: number, fat: number, fiber: number, totalCalories: number 
}) => {
    const radius = 85; // Radius reduced
    const stroke = 12; // Stroke reduced
    const center = radius + stroke;
    
    // 计算热量贡献 (用于可视化占比)
    const pCals = protein * 4;
    const cCals = carbs * 4;
    const fCals = fat * 9;
    const fibCals = fiber * 2; // 估算纤维占比，使其在图表中可见
    
    const totalCalc = pCals + cCals + fCals + fibCals;
    
    // 计算百分比
    const pPct = totalCalc > 0 ? pCals / totalCalc : 0;
    const cPct = totalCalc > 0 ? cCals / totalCalc : 0;
    const fPct = totalCalc > 0 ? fCals / totalCalc : 0;
    const fibPct = totalCalc > 0 ? fibCals / totalCalc : 0;

    // 间隙设置 (度数) - 增加间距使各营养成分更清晰
    const gap = totalCalc > 0 ? 12 : 0; 
    
    // 定义片段 (顺序: 蛋白(蓝) -> 碳水(黄) -> 纤维(绿) -> 脂肪(红))
    // 对应参考图: 右上(蓝) -> 下方(黄) -> 左侧(绿) -> 左上(红)
    const segments = [
        { key: 'protein', pct: pPct, color: '#3B82F6' }, // Blue
        { key: 'carbs', pct: cPct, color: '#F59E0B' },   // Amber
        { key: 'fiber', pct: fibPct, color: '#10B981' },  // Emerald
        { key: 'fat', pct: fPct, color: '#F43F5E' }      // Rose
    ].filter(s => s.pct > 0);
    
    const totalGapDegrees = segments.length * gap;
    const availableDegrees = 360 - totalGapDegrees;
    
    let currentAngle = 0; // 从顶部开始 (0度)
    
    return (
        <div className="relative flex items-center justify-center">
             <svg height={center * 2} width={center * 2} className="rotate-0">
                 {/* 空状态底环 */}
                 {totalCalc === 0 && (
                     <circle
                        stroke="#f3f4f6"
                        fill="transparent"
                        strokeWidth={stroke}
                        r={radius}
                        cx={center}
                        cy={center}
                        className="dark:stroke-zinc-800"
                     />
                 )}
                 
                 {segments.map((seg) => {
                     const segAngle = seg.pct * availableDegrees;
                     const start = currentAngle;
                     const end = currentAngle + segAngle;
                     
                     // 只有当角度大于0时才绘制
                     if (segAngle <= 0) return null;

                     const path = describeArc(center, center, radius, start, end);
                     
                     // 更新下一个起始角度
                     currentAngle = end + gap;
                     
                     return (
                         <path
                            key={seg.key}
                            d={path}
                            stroke={seg.color}
                            strokeWidth={stroke}
                            fill="none"
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                         />
                     );
                 })}
             </svg>
             <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-1">
                <span className="text-5xl font-extrabold text-slate-800 dark:text-white tracking-tight tabular-nums leading-none">
                    {Math.round(totalCalories)}
                </span>
                <span className="text-xs text-slate-400 font-bold mt-1">已摄入 (千卡)</span>
             </div>
        </div>
    );
};

// --- 组件：营养条 (1:1 还原参考图 - 垂直堆叠布局 - 放大版 & 纯净交互版) ---
const VerticalPillBar = ({ icon: Icon, label, current, target, colorClass, iconColor, iconBg }: any) => {
  const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0;
  
  // Mapping for hover effects based on base color (tailwind safe-list approach)
  // 移除所有 Shadow 相关映射，仅保留文字颜色变化
  const hoverColorMap: Record<string, string> = {
    'text-blue-500': 'group-hover:text-blue-600 dark:group-hover:text-blue-400',
    'text-amber-500': 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
    'text-emerald-500': 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    'text-rose-500': 'group-hover:text-rose-600 dark:group-hover:text-rose-400',
  };

  const hoverTextClass = hoverColorMap[iconColor] || '';

  return (
    <div className="group flex flex-col items-center gap-3 w-full cursor-pointer transition-transform duration-700 ease-out hover:-translate-y-2 py-2">
      {/* 1. Icon Bubble (Larger) - 移除阴影，保留缓慢旋转和放大 */}
      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${iconBg} mb-1 transition-transform duration-700 ease-out group-hover:scale-110 group-hover:rotate-6`}>
          <Icon size={20} className={`${iconColor} transition-colors duration-500`} strokeWidth={2.5} />
      </div>

      {/* 2. Bar Track (Wider & Taller) - 移除阴影，保留缓慢放大 */}
      <div className="h-44 w-14 bg-slate-50 dark:bg-zinc-800/80 rounded-[2rem] relative overflow-hidden border border-slate-100 dark:border-zinc-700/30 shadow-inner transition-all duration-700 ease-out group-hover:scale-[1.05] group-hover:bg-white dark:group-hover:bg-zinc-800">
        <div 
            className={`absolute bottom-0 w-full rounded-[2rem] transition-all duration-1000 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${colorClass} opacity-90 group-hover:opacity-100`}
            style={{ height: `${percentage}%` }}
        >
             {/* Shine Overlay Effect - 保留光感，更加平滑 */}
             <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
        </div>
      </div>

      {/* 3. Text Data (Scaled Up) - 更加平滑的放大 */}
      <div className="flex flex-col items-center gap-0.5 transition-all duration-700 ease-out">
         <span className="text-3xl font-black text-slate-800 dark:text-white leading-none tracking-tight transition-transform duration-700 ease-out group-hover:scale-110 group-hover:-translate-y-1 origin-bottom">
            {Math.round(current)}
         </span>
         <span className="text-xs font-bold text-slate-300 dark:text-zinc-600 font-sans group-hover:text-slate-400 dark:group-hover:text-zinc-500 transition-colors duration-500">
            {target}
         </span>
         <span className={`text-xs font-bold text-slate-500 dark:text-zinc-500 mt-1 transition-colors duration-500 ${hoverTextClass}`}>
            {label}
         </span>
      </div>
    </div>
  );
};

const Tracker: React.FC<TrackerProps> = ({
  isGuest,
  userProfile,
  foodLog,
  onUpdateProfile,
  onAddFood,
  onRemoveFood,
  onClearLog,
  onLogout,
  selectedDate,
  onDateChange,
  totalRecordDays = 0
}) => {
  // UI States
  const [viewMode, setViewMode] = useState<'tracker' | 'data'>('tracker');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showActivityPanel, setShowActivityPanel] = useState(false);

  // --- Dynamic Activity State (Multi-Select Support) ---
  const [selectedActivities, setSelectedActivities] = useState<ActivityType[]>(['Rest']);
  const [strengthSubtypes, setStrengthSubtypes] = useState<string[]>([]);
  const [cardioSubtypes, setCardioSubtypes] = useState<string[]>([]);
  
  const [duration, setDuration] = useState<number>(60);
  const [showDurationPopup, setShowDurationPopup] = useState(false);
  const durationRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  
  // Summary State from Backend
  const [dailySummary, setDailySummary] = useState<any>(null);

  // Input States
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const processingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Notification
  const [notify, setNotify] = useState<{ msg: string; type: NotificationType; visible: boolean }>({ msg: '', type: 'success', visible: false });
  const showToast = (msg: string, type: NotificationType = 'success') => setNotify({ msg, type, visible: true });

  // History Mode Logic
  const isHistory = useMemo(() => {
      const today = new Date().toISOString().split('T')[0];
      return selectedDate !== today;
  }, [selectedDate]);

  // Init: Load Data & Hydrate Status
  useEffect(() => {
    const initData = async () => {
        setDailySummary(null); // Reset summary on date change
        if (!isGuest) {
            try {
                // Fetch summary for the selected date to update activities and duration
                const summary: any = await getDailySummary(selectedDate);
                if (summary) {
                    setDailySummary(summary); // Store full summary

                    if (summary.trainingStatus) {
                        const rawStatus = summary.trainingStatus;
                        const newActivities: ActivityType[] = [];
                        
                        // Parse Strength
                        if (rawStatus.includes('力量')) {
                            newActivities.push('Strength');
                            // Extract content between 力量(...)
                            const match = rawStatus.match(/力量\((.*?)\)/);
                            if (match && match[1]) {
                                setStrengthSubtypes(match[1].split(','));
                            }
                        }
                        
                        // Parse Cardio
                        if (rawStatus.includes('有氧')) {
                            newActivities.push('Cardio');
                            const match = rawStatus.match(/有氧\((.*?)\)/);
                            if (match && match[1]) {
                                setCardioSubtypes(match[1].split(','));
                            }
                        }

                        if (newActivities.length === 0) newActivities.push('Rest');
                        setSelectedActivities(newActivities);
                    } else {
                        // Reset to default if no status found (e.g. new day)
                        setSelectedActivities(['Rest']);
                        setStrengthSubtypes([]);
                        setCardioSubtypes([]);
                    }
                    
                    if (summary.trainingDuration) {
                        setDuration(summary.trainingDuration);
                    } else {
                        setDuration(60);
                    }
                } else {
                    // No summary found for this date, reset to defaults
                    setSelectedActivities(['Rest']);
                    setStrengthSubtypes([]);
                    setCardioSubtypes([]);
                    setDuration(60);
                }
            } catch (e) { console.error(e); }
        }
    };
    initData();
  }, [isGuest, selectedDate]);

  // Click Outside Handler for Duration Popup
  useEffect(() => {
    function handleClickOutside(event: any) {
        if (
            durationRef.current && !durationRef.current.contains(event.target) &&
            popupRef.current && !popupRef.current.contains(event.target)
        ) {
            setShowDurationPopup(false);
        }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- Real-time Calculation Engine ---
  const dailyTarget = useMemo(() => {
      let bmr = (10 * userProfile.weight) + (6.25 * userProfile.height) - (5 * userProfile.age);
      if (userProfile.gender === Gender.MALE) bmr += 5; else bmr -= 161;
      
      const baseBurn = bmr * 1.2;
      let exerciseBurn = 0;

      if (!selectedActivities.includes('Rest')) {
          const hasStrength = selectedActivities.includes('Strength');
          const hasCardio = selectedActivities.includes('Cardio');
          
          let mets = 0;
          if (hasStrength && hasCardio) mets = 7.0;
          else if (hasStrength) mets = 6.0;
          else if (hasCardio) mets = 8.0;

          if (mets > 0) {
              exerciseBurn = mets * userProfile.weight * (duration / 60);
          }
      }

      const tdee = baseBurn + exerciseBurn;
      let targetCals = tdee;
      if (userProfile.goal === Goal.LOSE_WEIGHT) targetCals *= 0.85;      
      else if (userProfile.goal === Goal.GAIN_MUSCLE) targetCals *= 1.10; 
      targetCals = Math.max(1200, Math.round(targetCals));

      // Macros
      const hasMuscleGoal = userProfile.goal === Goal.GAIN_MUSCLE || selectedActivities.includes('Strength');
      const proteinFactor = hasMuscleGoal ? 2.0 : 1.6;
      const protein = Math.round(userProfile.weight * proteinFactor);
      
      const fat = Math.round(userProfile.weight * 0.8); 
      const carbs = Math.max(0, Math.round((targetCals - protein * 4 - fat * 9) / 4)); 
      const fiber = Math.round((targetCals / 1000) * 14);

      return { 
          calories: targetCals, 
          protein, 
          carbs, 
          fat, 
          fiber, 
          tdee: Math.round(tdee),
          exerciseBurn: Math.round(exerciseBurn)
      };
  }, [userProfile, selectedActivities, duration]);

  const totalCalories = foodLog.reduce((sum, item) => sum + item.calories, 0);
  const totalProtein = foodLog.reduce((sum, item) => sum + item.protein, 0);
  const totalCarbs = foodLog.reduce((sum, item) => sum + item.carbs, 0);
  const totalFat = foodLog.reduce((sum, item) => sum + item.fat, 0);
  const totalFiber = foodLog.reduce((sum, item) => sum + (item.fiber || 0), 0);
  
  // Safe access for summary values
  const summaryCalories = Number(dailySummary?.totalCalories || totalCalories || 0);
  const remainingCalories = Math.round(dailyTarget.calories - summaryCalories);

  // Define nutrients array for summary display
  const nutrients = [
    { 
        label: '蛋白质', 
        value: Number(dailySummary?.totalProtein || totalProtein || 0), 
        target: dailyTarget.protein, 
        icon: Zap, 
        colorClass: 'bg-blue-500', 
        iconBg: 'bg-blue-50 dark:bg-blue-900/20', 
        iconColor: 'text-blue-500' 
    },
    { 
        label: '碳水', 
        value: Number(dailySummary?.totalCarbs || totalCarbs || 0), 
        target: dailyTarget.carbs, 
        icon: Activity, 
        colorClass: 'bg-amber-400', 
        iconBg: 'bg-amber-50 dark:bg-amber-900/20', 
        iconColor: 'text-amber-500' 
    },
    { 
        label: '膳食纤维', 
        value: Number(dailySummary?.totalFiber || totalFiber || 0), 
        target: dailyTarget.fiber, 
        icon: Sprout, 
        colorClass: 'bg-emerald-500', 
        iconBg: 'bg-emerald-50 dark:bg-emerald-900/20', 
        iconColor: 'text-emerald-500' 
    },
    { 
        label: '脂肪', 
        value: Number(dailySummary?.totalFat || totalFat || 0), 
        target: dailyTarget.fat, 
        icon: Flame, 
        colorClass: 'bg-rose-500', 
        iconBg: 'bg-rose-50 dark:bg-rose-900/20', 
        iconColor: 'text-rose-500' 
    }
  ];

  // --- Handlers ---
  const toggleActivity = (type: ActivityType) => {
      if (type === 'Rest') {
          setSelectedActivities(['Rest']);
          setStrengthSubtypes([]);
          setCardioSubtypes([]);
          return;
      }
      
      let newActs = [...selectedActivities];
      if (newActs.includes('Rest')) newActs = [];
      
      if (newActs.includes(type)) {
          newActs = newActs.filter(a => a !== type);
          // If unselecting Strength/Cardio, clear their subtypes
          if (type === 'Strength') setStrengthSubtypes([]);
          if (type === 'Cardio') setCardioSubtypes([]);
      } else {
          newActs.push(type);
      }

      if (newActs.length === 0) {
          newActs = ['Rest'];
          setStrengthSubtypes([]);
          setCardioSubtypes([]);
      }
      setSelectedActivities(newActs);
  };

  const toggleSubtype = (category: 'Strength' | 'Cardio', subtype: string) => {
      if (category === 'Strength') {
          setStrengthSubtypes(prev => 
              prev.includes(subtype) ? prev.filter(i => i !== subtype) : [...prev, subtype]
          );
      } else {
          setCardioSubtypes(prev => 
              prev.includes(subtype) ? prev.filter(i => i !== subtype) : [...prev, subtype]
          );
      }
  };

  const handleAnalyzeAndAdd = async () => {
    if (processingRef.current) return;
    if (!inputText.trim() && !selectedImage) return;

    processingRef.current = true;
    setIsAnalyzing(true);

    try {
      let resultItems: any[] = [];
      if (selectedImage) {
        const result = await analyzeFoodImage(selectedImage, inputText);
        resultItems = result.items;
      } else {
        const result = await analyzeFoodText(inputText);
        resultItems = result.items;
      }

      for (const item of resultItems) {
        const newItem: FoodItem = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          name: item.name,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          fiber: item.fiber || 0,
          timestamp: Date.now()
        };
        onAddFood(newItem);
        // Explicitly pass selectedDate
        await addFoodDetail(newItem, selectedDate);
      }
      
      setInputText('');
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      showToast(`已添加 ${resultItems.length} 个食物`, 'success');
    } catch (e) {
      showToast("分析失败，请重试", 'error');
    } finally {
      processingRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleSyncClick = () => {
      if (window.confirm(`即将同步 ${selectedDate} 的数据到总表，确认？`)) {
          performSync();
      }
  };

  const performSync = async () => {
      setIsSyncing(true);
      try {
          // Update profile weight if changed (optional, maybe skip for history sync or use current profile weight)
          // For simplicity, we use current profile weight as the sync weight
          const syncWeight = userProfile.weight;

          const summary = {
              totalCalories: Math.round(totalCalories),
              totalProtein: Number(totalProtein.toFixed(1)),
              totalFat: Number(totalFat.toFixed(1)),
              totalCarbs: Number(totalCarbs.toFixed(1)),
              totalFiber: Number(totalFiber.toFixed(1)),
              calorieDeficit: remainingCalories,
          };

          let currentStatus = '休息日';
          if (!selectedActivities.includes('Rest')) {
              const parts = [];
              if (selectedActivities.includes('Strength')) {
                  const sub = strengthSubtypes.length > 0 ? `(${strengthSubtypes.join(',')})` : '';
                  parts.push(`力量${sub}`);
              }
              if (selectedActivities.includes('Cardio')) {
                  const sub = cardioSubtypes.length > 0 ? `(${cardioSubtypes.join(',')})` : '';
                  parts.push(`有氧${sub}`);
              }
              currentStatus = parts.join(' + ');
          }
          
          const currentDuration = selectedActivities.includes('Rest') ? 0 : duration;

          const override = {
              weight: syncWeight,
              trainingStatus: currentStatus,
              trainingDuration: currentDuration,
              date: selectedDate, // Explicitly pass selectedDate
              targetCalories: dailyTarget.calories,
              foodLog: foodLog
          };

          if (!isGuest) {
             await syncDailySummary(userProfile, summary, override);
          }
          
          showToast(`${selectedDate} 数据同步成功`, 'success');
      } catch (e) {
          console.error(e);
          showToast('同步失败，请重试', 'error');
      } finally {
          setIsSyncing(false);
      }
  };

  const handleOpenActivityPanel = async () => {
    if (showActivityPanel) return;
    
    setIsSyncing(true);
    try {
      const summary: any = await getDailySummary(selectedDate);
      if (summary) {
        let cloudActivities: ActivityType[] = [];
        let cloudStrengthSubtypes: string[] = [];
        let cloudCardioSubtypes: string[] = [];
        
        if (summary.trainingStatus) {
          const rawStatus = summary.trainingStatus;
          if (rawStatus.includes('力量')) {
            cloudActivities.push('Strength');
            const match = rawStatus.match(/力量\((.*?)\)/);
            if (match && match[1]) cloudStrengthSubtypes = match[1].split(',');
          }
          if (rawStatus.includes('有氧')) {
            cloudActivities.push('Cardio');
            const match = rawStatus.match(/有氧\((.*?)\)/);
            if (match && match[1]) cloudCardioSubtypes = match[1].split(',');
          }
          if (cloudActivities.length === 0) cloudActivities.push('Rest');
        } else {
          cloudActivities = ['Rest'];
        }

        const cloudDuration = summary.trainingDuration || 60;

        setSelectedActivities(cloudActivities);
        setStrengthSubtypes(cloudStrengthSubtypes);
        setCardioSubtypes(cloudCardioSubtypes);
        setDuration(cloudDuration);
      }
    } catch (e) {
      console.error("Pre-flight check failed:", e);
    } finally {
      setIsSyncing(false);
      setShowActivityPanel(true);
    }
  };

  const handleTrainingSync = async () => {
    setIsSyncing(true);
    try {
      let currentStatus = '休息日';
      if (!selectedActivities.includes('Rest')) {
        const parts = [];
        if (selectedActivities.includes('Strength')) {
          const sub = strengthSubtypes.length > 0 ? `(${strengthSubtypes.join(',')})` : '';
          parts.push(`力量${sub}`);
        }
        if (selectedActivities.includes('Cardio')) {
          const sub = cardioSubtypes.length > 0 ? `(${cardioSubtypes.join(',')})` : '';
          parts.push(`有氧${sub}`);
        }
        currentStatus = parts.join(' + ');
      }
      
      const currentDuration = selectedActivities.includes('Rest') ? 0 : duration;

      const result = await syncTrainingStatus(selectedDate, currentStatus, currentDuration);
      if (result) {
        showToast("打卡状态已保存");
        setShowActivityPanel(false);
        // Refresh summary
        const summary: any = await getDailySummary(selectedDate);
        if (summary) setDailySummary(summary);
      } else {
        showToast("同步失败", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("同步异常", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearAll = async () => {
      if(!window.confirm(`确定要清空 ${selectedDate} 的记录吗?`)) return;
      onClearLog();
      if (!isGuest) {
          try { await clearFoodDetails(selectedDate); showToast('已清空', 'success'); } 
          catch(e) { showToast('清空失败', 'error'); }
      }
  };

  const handleExport = () => {
      if (foodLog.length === 0) {
          showToast('暂无记录可导出', 'error');
          return;
      }
      const dataToExport = foodLog.map(item => ({
          时间: new Date(item.timestamp).toLocaleTimeString(),
          食物名称: item.name,
          热量: item.calories,
          蛋白质: item.protein,
          碳水: item.carbs,
          脂肪: item.fat,
          膳食纤维: item.fiber || 0
      }));
      generateCSVAndDownload(dataToExport);
      showToast('已下载 CSV 文件', 'success');
  };

  if (viewMode === 'data') {
    return <DataView userProfile={userProfile} onBack={() => setViewMode('tracker')} />;
  }

  // --- Dynamic Status Label ---
  const getStatusLabel = () => {
      if (selectedActivities.includes('Rest')) return '今日未打卡';
      
      const parts = [];
      if (selectedActivities.includes('Strength')) {
          parts.push(strengthSubtypes.length > 0 ? `力量(${strengthSubtypes.join(',')})` : '力量');
      }
      if (selectedActivities.includes('Cardio')) {
          parts.push(cardioSubtypes.length > 0 ? `有氧(${cardioSubtypes.join(',')})` : '有氧');
      }
      
      return parts.join(' + ');
  };
  
  const statusLabel = getStatusLabel();

  return (
    <div className="w-full md:w-[61.1%] mx-auto min-h-screen bg-transparent md:p-8 transition-all relative">
      <Notification message={notify.msg} type={notify.type} isVisible={notify.visible} onClose={() => setNotify(prev => ({...prev, visible: false}))} />

      <UserProfileModal 
        isOpen={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
        userProfile={userProfile} 
        onUpdate={(profile) => {
            onUpdateProfile(profile);
            showToast('个人资料已保存', 'success');
        }} 
        onLogout={onLogout}
        isGuest={isGuest} 
        totalRecordDays={totalRecordDays}
      />
      <PlanSettingsModal isOpen={showPlanModal} onClose={() => setShowPlanModal(false)} userProfile={userProfile} onUpdate={onUpdateProfile} />

      <div className="p-6 pb-32 md:p-0 md:pb-0">
        
        {/* Header - Re-designed */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
          <div className="flex items-center gap-6">
              <button onClick={() => setShowProfileModal(true)} className="relative group h-16 w-16 rounded-full border-2 border-white shadow-sm p-0.5 hover:border-blue-500 transition-all">
                  <img src={userProfile.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=User"} className="w-full h-full rounded-full object-cover bg-zinc-100" />
                  <div className="absolute bottom-0 right-0 bg-slate-900 text-white p-2 rounded-full"><Edit size={12} /></div>
              </button>
              <div>
                  <div className="flex items-center gap-3">
                      <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Hello, {userProfile.username || 'Admin'}</h1>
                      
                      {/* Date Picker - Natural Trigger Implementation */}
                      <div className="relative group flex items-center bg-white/80 dark:bg-zinc-800/80 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-700/50 shadow-sm rounded-full hover:scale-105 transition-all overflow-hidden">
                          <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                          <div className="relative h-9 px-4 flex items-center gap-2 cursor-pointer">
                              <Calendar size={14} className="text-slate-500 dark:text-zinc-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors pointer-events-none" />
                              <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors pointer-events-none">
                                  {selectedDate}
                              </span>
                              {/* Transparent Input Overlay for Natural Trigger */}
                              <input 
                                  type="date" 
                                  required
                                  value={selectedDate}
                                  onChange={(e) => onDateChange(e.target.value)}
                                  max={new Date().toISOString().split('T')[0]}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:opacity-0"
                              />
                          </div>
                          {/* Back to Today Button */}
                          {isHistory && (
                              <button 
                                  onClick={(e) => { e.stopPropagation(); onDateChange(new Date().toISOString().split('T')[0]); }}
                                  className="h-9 px-3 flex items-center text-blue-600 dark:text-blue-400 text-xs font-bold hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors border-l border-zinc-200/50 dark:border-zinc-700/50 z-20 relative"
                              >
                                  回到今天
                              </button>
                          )}
                      </div>
                  </div>
                  <p className="text-base text-slate-500 font-medium mt-1">
                      {`正在编辑：${selectedDate}${!isHistory ? ' (今天)' : ''}`}
                  </p>
              </div>
          </div>
          
          <div className="flex gap-4">
               {/* 1. Upload/Sync Button */}
               <button 
                 onClick={handleSyncClick} 
                 disabled={isSyncing} 
                 title={`同步 ${selectedDate} 数据`}
                 className="w-12 h-12 flex items-center justify-center rounded-full bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 text-slate-400 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white shadow-sm transition-all hover:scale-105 active:scale-95"
               >
                   {isSyncing ? <Loader2 className="animate-spin" size={20}/> : <CloudUpload size={20} />}
               </button>

               {/* 2. Download/Export Button */}
               <button 
                 onClick={handleExport}
                 title="导出CSV"
                 className="w-12 h-12 flex items-center justify-center rounded-full bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 text-slate-400 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white shadow-sm transition-all hover:scale-105 active:scale-95"
               >
                   <Download size={20} />
               </button>

               {/* 4. Data View (Large Pill) */}
               {!isGuest && (
                 <button 
                    onClick={() => setViewMode('data')} 
                    className="h-12 px-6 flex items-center gap-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-black font-bold shadow-lg shadow-slate-900/20 dark:shadow-white/10 hover:scale-105 active:scale-95 transition-all"
                 >
                     <Table2 size={20} />
                     <span>在线总表</span>
                 </button>
               )}
          </div>
        </div>

        {/* --- Main Dashboard Grid --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
            
            {/* 1. Calories Card (Top Left) - Increased Height */}
            <div className="col-span-1 bg-white dark:bg-[#111] rounded-[2.5rem] p-8 shadow-sm border border-zinc-100 dark:border-zinc-800 flex flex-col relative h-[500px]">
                <div className="flex items-center gap-3 mb-2">
                    <Flame size={24} className="text-orange-500" />
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">热量摄入</h3>
                </div>
                
                <div className="flex items-center gap-2 mb-6">
                     <div className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold flex items-center gap-2">
                        <Coffee size={14}/> 今日计划: {userProfile.goal}
                     </div>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center -mt-4">
                    <MacroRingChart 
                        totalCalories={summaryCalories} 
                        protein={Number(dailySummary?.totalProtein || totalProtein || 0)}
                        carbs={Number(dailySummary?.totalCarbs || totalCarbs || 0)}
                        fat={Number(dailySummary?.totalFat || totalFat || 0)}
                        fiber={Number(dailySummary?.totalFiber || totalFiber || 0)}
                    />
                </div>

                <div className="flex justify-center mt-6">
                    <div className="bg-zinc-50 dark:bg-zinc-900 rounded-full px-8 py-3 flex items-center gap-6 text-base font-medium text-slate-500">
                        <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> 目标: <span className="text-slate-800 dark:text-white font-bold">{dailyTarget.calories}</span></span>
                        <div className="w-px h-4 bg-zinc-300"></div>
                        <span>剩余: <span className="text-slate-800 dark:text-white font-bold">{remainingCalories}</span></span>
                    </div>
                </div>
            </div>

            {/* 2. Macros Card (Top Right - Spans 2 cols) - Increased Height & Tighter Gap */}
            <div className="col-span-1 lg:col-span-2 bg-white dark:bg-zinc-900 rounded-[2.5rem] p-6 md:p-8 shadow-sm border border-zinc-100 dark:border-zinc-800 flex flex-col h-[500px]">
                {/* Header Section */}
                <div className="flex items-center justify-between mb-10">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                        <Activity size={24} className="text-blue-500"/> 营养详情
                    </h3>
                    <button onClick={() => setShowPlanModal(true)} className="px-5 py-2.5 rounded-full bg-white border border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-800 dark:border-zinc-700 dark:hover:bg-zinc-700 text-sm font-bold text-slate-600 dark:text-zinc-300 flex items-center gap-2 transition-colors shadow-sm">
                        🤔 吃什么补齐?
                    </button>
                </div>
                
                {/* 营养柱状图 - 还原设计图 - 增加间距使各营养成分保持距离 */}
                <div className="flex-1 grid grid-cols-4 gap-4 md:gap-8 px-2 md:px-6 pb-4">
                    {nutrients.map((nutrient) => (
                        <VerticalPillBar 
                            key={nutrient.label}
                            icon={nutrient.icon} 
                            label={nutrient.label} 
                            current={nutrient.value || 0} 
                            target={nutrient.target} 
                            colorClass={nutrient.colorClass} 
                            iconBg={nutrient.iconBg} 
                            iconColor={nutrient.iconColor}
                        />
                    ))}
                </div>
            </div>
        </div>

        {/* --- Middle Row: Input --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
            {/* Input Area (Span 3) - 1:1 Design Match */}
            <div className="col-span-1 lg:col-span-3 flex items-center transition-all duration-300">
                 <div className="w-full bg-white dark:bg-zinc-900 rounded-[2.5rem] p-4 flex items-center gap-6 shadow-sm border border-zinc-100 dark:border-zinc-800 h-[130px]">
                     <div className="pl-8 flex-1 flex items-center gap-6">
                        <Utensils className="text-slate-300" size={32} />
                        <input 
                           className="w-full bg-transparent h-16 outline-none text-2xl text-slate-800 dark:text-white placeholder-slate-300 font-medium" 
                           placeholder={selectedImage ? "图片已就绪，添加描述..." : `吃了什么？ (${selectedDate})`}
                           value={inputText}
                           onChange={e => setInputText(e.target.value)}
                           onKeyDown={e => e.key === 'Enter' && handleAnalyzeAndAdd()}
                         />
                     </div>
                     
                     <div className="flex items-center gap-4 pr-4">
                         <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
                             const file = e.target.files?.[0];
                             if(file) {
                                 const reader = new FileReader();
                                 reader.onloadend = () => setSelectedImage(reader.result as string);
                                 reader.readAsDataURL(file);
                             }
                         }} />
                         <button onClick={() => fileInputRef.current?.click()} className={`p-4 transition-colors ${selectedImage ? 'text-blue-500' : 'text-slate-300 hover:text-slate-500'}`}>
                             <Camera size={32} strokeWidth={1.5} />
                         </button>
                         <button 
                            onClick={handleAnalyzeAndAdd} 
                            disabled={isAnalyzing} 
                            className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-[1.2rem] flex items-center justify-center text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 active:scale-95 disabled:opacity-70 disabled:hover:scale-100 transition-all duration-300"
                         >
                             {isAnalyzing ? <Loader2 className="animate-spin" size={32}/> : <Plus size={36} />}
                         </button>
                     </div>
                 </div>
            </div>
        </div>

        {/* --- Daily Record Title --- */}
        <div className="mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">今日记录 (云端同步)</h3>
        </div>

        {/* --- Log List (Merged Card Design) --- */}
        {foodLog.length === 0 ? (
            <div className="w-full h-40 rounded-[2.5rem] border-2 border-dashed border-slate-300 dark:border-zinc-700 flex items-center justify-center">
                <span className="text-slate-400 dark:text-zinc-500 font-medium text-lg">暂无记录，请添加食物</span>
            </div>
        ) : (
            <div className="bg-white dark:bg-zinc-900 rounded-[2rem] p-6 shadow-sm border border-zinc-100 dark:border-zinc-800">
                 <div className="flex flex-col">
                  {foodLog.slice().reverse().map((item, index, arr) => (
                      <div key={item.id} className={`flex items-center gap-4 group ${index !== arr.length - 1 ? 'mb-4 pb-4 border-b border-dashed border-zinc-100 dark:border-zinc-800' : ''}`}>
                          {/* Icon Box */}
                          <div className="w-12 h-12 rounded-2xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-xl shrink-0">
                             🥣
                          </div>
                          
                          <div className="flex-1 min-w-0">
                              {/* Title & Time */}
                              <div className="flex items-baseline gap-3 mb-1">
                                  <h4 className="font-bold text-slate-800 dark:text-white text-lg truncate">{item.name}</h4>
                                  <span className="text-xs text-slate-300 font-medium">{new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                              </div>
                              
                              {/* Macros Row (Small Icons + Values) */}
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
                                  <span className="flex items-center gap-1 text-orange-500"><Flame size={12} fill="currentColor"/> {Math.round(item.calories)}</span>
                                  <span className="flex items-center gap-1 text-blue-500"><Zap size={12} fill="currentColor"/> {item.protein}</span>
                                  <span className="flex items-center gap-1 text-amber-500"><Activity size={12} fill="currentColor"/> {item.carbs}</span>
                                  <span className="flex items-center gap-1 text-emerald-500"><Sprout size={12} fill="currentColor"/> {item.fiber}</span>
                                  <span className="flex items-center gap-1 text-rose-500"><Droplets size={12} fill="currentColor"/> {item.fat}</span>
                              </div>
                          </div>

                          <button onClick={() => onRemoveFood(item.id)} className="self-center p-2 text-zinc-200 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100">
                                  <Trash2 size={18} />
                          </button>
                      </div>
                  ))}
                  
                  {/* REMOVED BOTTOM CLEAR BUTTON HERE */}
                 </div>
            </div>
        )}
      </div>

      {/* Floating Check-in Button and Activity Panel */}
      <div className="fixed right-6 top-1/2 -translate-y-1/2 z-50 flex justify-end">
          {/* Morphing Container */}
          <div className={`relative z-20 flex flex-col transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-2xl hover:shadow-xl bg-white dark:bg-zinc-900 border-2 ${showActivityPanel ? 'w-[380px] h-[160px] rounded-[32px] translate-y-[17px] border-transparent' : 'w-[110px] h-[56px] rounded-full cursor-pointer hover:scale-105 active:scale-95 translate-y-0 border-slate-900 dark:border-white'}`}
               onClick={() => !showActivityPanel && handleOpenActivityPanel()}>
               
               {/* Inner Clipping Container */}
               <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                   {/* Collapsed Button Content */}
                   <div className={`absolute inset-0 flex items-center justify-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 transition-opacity duration-300 ${showActivityPanel ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                       {isSyncing && !showActivityPanel ? <Loader2 className="animate-spin" size={20} /> : <Check size={20} strokeWidth={2.5} />}
                       <span className="font-bold text-base">打卡</span>
                   </div>

                   {/* Expanded Panel Content */}
                   <div className={`absolute inset-0 flex transition-opacity duration-300 delay-100 ${showActivityPanel ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                       {/* Left Content */}
                       <div className="flex-1 p-4 flex flex-col justify-between">
                           {/* Header: Title */}
                           <div className="flex items-center justify-between">
                               <h4 className="text-sm font-black text-slate-900 dark:text-white">今日运动</h4>
                               <div className="flex items-center gap-2">
                                   <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500">
                                       {selectedActivities.length > 0 ? selectedActivities.map(a => a === 'Strength' ? '力量' : a === 'Cardio' ? '有氧' : '休息').join(' + ') : '未开始'}
                                   </span>
                               </div>
                           </div>

                           {/* Controls Row (Square Rectangles) */}
                           <div className="flex items-center gap-2" ref={durationRef}>
                               <button onClick={(e) => {
                                       e.stopPropagation();
                                       if (selectedActivities.includes('Strength')) {
                                           if (!showDurationPopup) setShowDurationPopup(true);
                                           else {
                                               toggleActivity('Strength');
                                               if (selectedActivities.length === 1) setShowDurationPopup(false);
                                           }
                                       } else {
                                           toggleActivity('Strength');
                                           setShowDurationPopup(true);
                                       }
                                   }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Strength') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Dumbbell size={20} />
                                   <div className="flex items-center gap-0.5">
                                       力量
                                       <ChevronDown size={10} className={`transition-transform ${showDurationPopup && selectedActivities.includes('Strength') ? 'rotate-180' : ''}`} />
                                   </div>
                               </button>
                               <button onClick={(e) => {
                                       e.stopPropagation();
                                       if (selectedActivities.includes('Cardio')) {
                                           if (!showDurationPopup) setShowDurationPopup(true);
                                           else {
                                               toggleActivity('Cardio');
                                               if (selectedActivities.length === 1) setShowDurationPopup(false);
                                           }
                                       } else {
                                           toggleActivity('Cardio');
                                           setShowDurationPopup(true);
                                       }
                                   }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Cardio') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Activity size={20} />
                                   <div className="flex items-center gap-0.5">
                                       有氧
                                       <ChevronDown size={10} className={`transition-transform ${showDurationPopup && selectedActivities.includes('Cardio') ? 'rotate-180' : ''}`} />
                                   </div>
                               </button>
                               <button onClick={(e) => {
                                       e.stopPropagation();
                                       toggleActivity('Rest');
                                       setShowDurationPopup(false);
                                   }} 
                                   className={`flex-1 aspect-square flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold transition-all rounded-xl border-2 ${
                                       selectedActivities.includes('Rest') 
                                       ? 'bg-blue-600 border-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' 
                                       : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-500 hover:border-blue-400 hover:text-blue-500'
                                   }`}>
                                   <Coffee size={20} />
                                   <span>休息</span>
                               </button>
                           </div>
                       </div>

                       {/* Right Sync Button (Black) */}
                       <button 
                           onClick={(e) => {
                               e.stopPropagation();
                               handleTrainingSync();
                           }}
                           disabled={isSyncing}
                           className="w-[80px] h-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex flex-col items-center justify-center gap-1.5 shrink-0 transition-colors disabled:opacity-70 hover:bg-slate-800 dark:hover:bg-zinc-100"
                       >
                           {isSyncing ? <Loader2 className="animate-spin" size={20}/> : <CloudUpload size={20} />}
                           <span className="text-sm font-bold">同步</span>
                       </button>
                   </div>
               </div>
               
               {/* Downward Overlay Expansion Panel */}
               <div 
                   ref={popupRef}
                   className={`absolute top-full left-0 w-full mt-2 bg-gradient-to-br from-white to-gray-50 dark:from-zinc-900 dark:to-zinc-800/80 rounded-3xl shadow-md border border-gray-100 dark:border-zinc-800 transition-all duration-300 origin-top z-50 overflow-hidden ${
                       showDurationPopup && showActivityPanel ? 'opacity-100 scale-y-100 pointer-events-auto' : 'opacity-0 scale-y-0 pointer-events-none'
                   }`}
               >
                       <div className="p-6">
                           <div className="flex justify-between items-center mb-6">
                               <span className="text-sm font-bold text-slate-400">运动时长调整</span>
                               <span className="text-lg font-black text-blue-600">{duration} min</span>
                           </div>
                           <input 
                               type="range" 
                               min="15" max="180" step="15" 
                               value={duration} onChange={(e) => setDuration(Number(e.target.value))}
                               className="w-full h-3 bg-zinc-100 dark:bg-zinc-800 rounded-full appearance-none cursor-pointer accent-blue-600 mb-8"
                           />
                           <div className="grid grid-cols-4 gap-4 mb-6">
                               {[30, 45, 60, 90].map(m => (
                                   <button 
                                       key={m} 
                                       onClick={() => setDuration(m)}
                                       className={`py-3 rounded-2xl text-sm font-bold border transition-colors ${
                                           duration === m 
                                           ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                                           : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:bg-gray-50 dark:hover:bg-zinc-700'
                                       }`}
                                   >
                                       {m}
                                   </button>
                               ))}
                           </div>

                           {/* Strength Options */}
                           {selectedActivities.includes('Strength') && (
                               <div className="mb-4 pt-6 border-t border-gray-100 dark:border-zinc-800">
                                   <span className="text-sm font-bold text-slate-400 block mb-4">力量训练部位</span>
                                   <div className="flex flex-wrap gap-3">
                                       {STRENGTH_OPTIONS.map(opt => (
                                           <button
                                               key={opt}
                                               onClick={() => toggleSubtype('Strength', opt)}
                                               className={`px-4 py-2 rounded-2xl text-sm font-bold border transition-all flex items-center gap-2 ${
                                                   strengthSubtypes.includes(opt)
                                                   ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 shadow-sm'
                                                   : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:bg-gray-50 dark:hover:bg-zinc-700'
                                               }`}
                                           >
                                               {opt}
                                               {strengthSubtypes.includes(opt) && <Check size={14} />}
                                           </button>
                                       ))}
                                   </div>
                               </div>
                           )}

                           {/* Cardio Options */}
                           {selectedActivities.includes('Cardio') && (
                               <div className="mb-2 pt-6 border-t border-gray-100 dark:border-zinc-800">
                                   <span className="text-sm font-bold text-slate-400 block mb-4">有氧训练项目</span>
                                   <div className="flex flex-wrap gap-3">
                                       {CARDIO_OPTIONS.map(opt => (
                                           <button
                                               key={opt}
                                               onClick={() => toggleSubtype('Cardio', opt)}
                                               className={`px-4 py-2 rounded-2xl text-sm font-bold border transition-all flex items-center gap-2 ${
                                                   cardioSubtypes.includes(opt)
                                                   ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                                                   : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-slate-500 hover:bg-gray-50 dark:hover:bg-zinc-700'
                                               }`}
                                           >
                                               {opt}
                                               {cardioSubtypes.includes(opt) && <Check size={14} />}
                                           </button>
                                       ))}
                                   </div>
                               </div>
                           )}
                       </div>
                   </div>
              </div>
          </div>
      </div>
  );
};

export default Tracker;