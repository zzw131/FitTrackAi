import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, Loader2, Flame, Zap, Activity, Droplets, Sprout, Trash2, 
  Image as ImageIcon, X, Dumbbell,
  CloudUpload, Table2, Utensils, Minus, Coffee,
  Camera, Edit, Footprints, ChevronRight, HelpCircle,
  Clock, ChevronDown, Check, Calendar
} from 'lucide-react';
import { UserProfile, FoodItem, Gender, Goal, WeeklySchedule } from '../types';
import { analyzeFoodText, analyzeFoodImage } from '../services/geminiService';
import { addFoodDetail, getFoodDetails, syncDailySummary, getDailySummary, updateUserProfile, clearFoodDetails, syncTrainingStatus } from '../services/apiService';
import DataView from './DataView';
import { Notification, NotificationType } from './Notification';
import { UserProfileModal } from './UserProfileModal';
import { WorkoutCheckIn } from './WorkoutCheckIn';

interface TrackerProps {
  isGuest: boolean;
  userProfile: UserProfile;
  foodLog: FoodItem[];
  onUpdateProfile: (p: UserProfile) => void; 
  onAddFood: (item: FoodItem) => void;
  onRemoveFood: (id: string) => Promise<void>;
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
            className={`absolute bottom-0 w-full rounded-[2rem] transition-[height] duration-1000 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${colorClass} opacity-90 group-hover:opacity-100`}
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

  // --- Dynamic Activity State (Multi-Select Support) ---
  const [selectedActivities, setSelectedActivities] = useState<ActivityType[]>(['Rest']);
  const [strengthSubtypes, setStrengthSubtypes] = useState<string[]>([]);
  const [cardioSubtypes, setCardioSubtypes] = useState<string[]>([]);
  
  const [duration, setDuration] = useState<number>(60);
  
  // Summary State from Backend
  const [dailySummary, setDailySummary] = useState<any>(null);

  // Input States
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const processingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [svgDim, setSvgDim] = useState({ w: 0, h: 0 });

  // Notification
  const [notify, setNotify] = useState<{ msg: string; type: NotificationType; visible: boolean }>({ msg: '', type: 'success', visible: false });
  const showToast = (msg: string, type: NotificationType = 'success') => setNotify({ msg, type, visible: true });

  // History Mode Logic
  const isHistory = useMemo(() => {
      const today = new Date().toISOString().split('T')[0];
      return selectedDate !== today;
  }, [selectedDate]);

  // Capsule Resize Observer for Neon Trace
  useEffect(() => {
      if (!capsuleRef.current) return;
      const updateDim = () => {
          if (capsuleRef.current) {
              setSvgDim({
                  w: capsuleRef.current.offsetWidth,
                  h: capsuleRef.current.offsetHeight
              });
          }
      };
      
      const observer = new ResizeObserver(updateDim);
      observer.observe(capsuleRef.current);
      updateDim();
      
      return () => observer.disconnect();
  }, []);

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



  // --- Real-time Calculation Engine ---
  const dailyTarget = useMemo(() => {
      const { weight, height, age, gender } = userProfile;
      const bmr = (10 * weight) + (6.25 * height) - (5 * age) + (gender === Gender.MALE ? 5 : -161);
      const baseBurn = bmr * 1.2;
      
      let mets = 0;
      if (selectedActivities.includes('Strength') && selectedActivities.includes('Cardio')) {
          mets = 7.0;
      } else if (selectedActivities.includes('Strength')) {
          mets = 6.0;
      } else if (selectedActivities.includes('Cardio')) {
          mets = 8.0;
      } else if (selectedActivities.includes('Rest')) {
          mets = 0;
      }
      
      const exerciseBurn = mets * weight * (duration / 60);
      const tdee = baseBurn + exerciseBurn;

      let targetCals = tdee - 300;
      const protein = weight * 2.2;
      const fat = weight * 0.9;
      let carbs = (targetCals - (protein * 4) - (fat * 9)) / 4;

      if (carbs < 50) {
          carbs = 50;
          targetCals = (protein * 4) + (fat * 9) + (carbs * 4);
      }
      
      const fiber = (targetCals / 1000) * 14;

      return {
          calories: Math.round(targetCals),
          protein: Math.round(protein),
          carbs: Math.round(carbs),
          fat: Math.round(fat),
          fiber: Math.round(fiber),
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
    }
  };

  const handleTrainingSync = async () => {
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
        // Refresh summary
        const summary: any = await getDailySummary(selectedDate);
        if (summary) setDailySummary(summary);
      } else {
        showToast("同步失败", "error");
        throw new Error("同步失败");
      }
    } catch (e) {
      console.error(e);
      showToast("同步异常", "error");
      throw e;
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

  const handleRemoveFood = async (id: string) => {
      if (window.confirm("确定要删除这条记录吗？")) {
          try {
              await onRemoveFood(id);
              showToast("记录已成功删除", "success");
          } catch (error) {
              console.error("删除记录失败:", error);
              showToast("删除失败，请稍后重试", "error");
          }
      }
  };

  if (viewMode === 'data') {
    return (
      <div className="fixed inset-0 z-[100] bg-white dark:bg-zinc-950 overflow-hidden">
        <DataView userProfile={userProfile} onBack={() => setViewMode('tracker')} />
      </div>
    );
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

  // Generate SVG Path for Neon Trace
  let neonPathD = "";
  if (svgDim.w > 0 && svgDim.h > 0) {
      const inset = 1; // Half of strokeWidth=2
      const w = svgDim.w;
      const h = svgDim.h;
      const r = (h - 2 * inset) / 2;
      const cx = w / 2;
      
      neonPathD = `M ${cx} ${inset} ` +
              `L ${w - inset - r} ${inset} ` +
              `A ${r} ${r} 0 0 1 ${w - inset} ${inset + r} ` +
              `L ${w - inset} ${h - inset - r} ` +
              `A ${r} ${r} 0 0 1 ${w - inset - r} ${h - inset} ` +
              `L ${inset + r} ${h - inset} ` +
              `A ${r} ${r} 0 0 1 ${inset} ${h - inset - r} ` +
              `L ${inset} ${inset + r} ` +
              `A ${r} ${r} 0 0 1 ${inset + r} ${inset} ` +
              `Z`;
  }

  return (
    <div className="w-full md:w-[92%] lg:w-[92%] xl:w-[61.1%] mx-auto min-h-screen bg-transparent md:p-8 relative pb-40">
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

      <div className="p-3 sm:p-6 pb-32 md:p-0 md:pb-0">
        
        {/* Header - Re-designed */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-start mb-4 sm:mb-6 md:mb-10 gap-3 sm:gap-4 md:gap-6">
          <div className="flex items-start gap-1.5 sm:gap-3 md:gap-4 lg:gap-6">
              <button onClick={() => setShowProfileModal(true)} className="relative group h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 lg:h-20 lg:w-20 rounded-full border-2 border-white shadow-sm p-0.5 hover:border-blue-500 transition-all">
                  <img src={userProfile.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=User"} className="w-full h-full rounded-full object-cover bg-zinc-100" />
              </button>
              <div>
                  <div className="flex flex-col items-start gap-1.5 sm:gap-2 md:gap-3">
                      <h1 className="text-sm sm:text-base md:text-lg lg:text-2xl font-bold text-slate-800 dark:text-white tracking-tight whitespace-nowrap pl-[26px] sm:pl-[34px] md:pl-[42px] lg:pl-[56px]">Hello, {userProfile.username || 'Admin'}</h1>
                      
                      {/* Date Picker - Natural Trigger Implementation */}
                      <div className="relative group flex items-center bg-white/80 dark:bg-zinc-800/80 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-700/50 shadow-sm rounded-full hover:scale-105 transition-all overflow-hidden shrink-0">
                          <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                          <div className="relative h-8 sm:h-9 md:h-10 lg:h-12 px-2 sm:px-3 md:px-4 lg:px-6 flex items-center gap-1 sm:gap-1.5 lg:gap-2 cursor-pointer">
                              <Calendar size={14} className="sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-slate-500 dark:text-zinc-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors pointer-events-none" />
                              <span className="text-xs sm:text-sm md:text-base lg:text-lg font-bold text-slate-700 dark:text-zinc-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors pointer-events-none">
                                  {`${selectedDate} (${new Date(selectedDate + 'T00:00:00').toLocaleDateString('zh-CN', { weekday: 'short' })})`}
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
                                   className="h-8 sm:h-9 md:h-10 lg:h-12 px-2 sm:px-3 md:px-4 lg:px-5 flex items-center text-blue-600 dark:text-blue-400 text-xs sm:text-sm md:text-base lg:text-lg font-bold hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors border-l border-zinc-200/50 dark:border-zinc-700/50 z-20 relative"
                               >
                                   今天
                               </button>
                           )}
                      </div>
                  </div>
              </div>
          </div>
          
          <div className="flex gap-1 sm:gap-2 md:gap-3 lg:gap-4">
               {/* 1. Upload/Sync Button */}
               <button 
                 onClick={handleSyncClick} 
                 disabled={isSyncing} 
                 title={`同步 ${selectedDate} 数据`}
                 className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 flex items-center justify-center rounded-full bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 text-slate-400 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white shadow-sm transition-all hover:scale-105 active:scale-95"
               >
                   {isSyncing ? <Loader2 className="animate-spin" size={18}/> : <CloudUpload size={18} className="sm:w-5 sm:h-5 md:w-6 md:h-6" />}
               </button>

               {/* 4. Data View (Large Pill) */}
               {!isGuest && (
                 <button 
                    onClick={() => setViewMode('data')} 
                    className="h-10 sm:h-12 md:h-14 lg:h-16 px-4 sm:px-6 md:px-8 lg:px-10 flex items-center gap-1 sm:gap-2 md:gap-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-black font-bold shadow-lg shadow-slate-900/20 dark:shadow-white/10 hover:scale-105 active:scale-95 transition-all"
                 >
                     <Table2 size={18} className="sm:w-5 sm:h-5 md:w-6 md:h-6" />
                     <span className="text-xs sm:text-sm md:text-base lg:text-lg">在线总表</span>
                 </button>
               )}
          </div>
        </div>

        {/* --- Main Dashboard Grid --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
            
            {/* 1. Calories Card (Top Left) - Increased Height */}
            <div className="col-span-1 bg-white dark:bg-[#111] rounded-[2.5rem] p-8 shadow-sm border border-zinc-100 dark:border-zinc-800 flex flex-col relative h-[500px]">
                <div className="flex items-center gap-3 mb-6">
                    <Flame size={24} className="text-orange-500" />
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">热量摄入</h3>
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

                <div className="flex justify-center mt-6 overflow-hidden w-full">
                    <div className="bg-zinc-50 dark:bg-zinc-900 rounded-full px-2 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-3 text-[clamp(0.6rem,2vw,0.85rem)] font-medium text-slate-500 whitespace-nowrap min-w-0 max-w-full">
                        <span className="flex items-center gap-1 shrink-0"><span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 shrink-0"></span> 目标: <span className="text-slate-800 dark:text-white font-bold">{dailyTarget.calories}</span></span>
                        <div className="w-px h-3 bg-zinc-300 shrink-0"></div>
                        <span className="shrink-0">剩余: <span className="text-slate-800 dark:text-white font-bold">{remainingCalories}</span></span>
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

        {/* --- Floating Input Capsule --- */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full md:w-[92%] lg:w-[92%] xl:w-[61.1%] px-4 md:px-0 z-50 transition-all duration-500 animate-in fade-in slide-in-from-bottom-10">
             <style>{`
                 @keyframes neon-trace {
                     0% { stroke-dashoffset: 100; }
                     100% { stroke-dashoffset: 0; }
                 }
             `}</style>
             <div ref={capsuleRef} className="relative w-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-2xl rounded-full p-2 md:p-3 flex items-center gap-2 md:gap-4 shadow-[0_20px_50px_rgba(59,130,246,0.15)] h-[80px] md:h-[100px]">
                 {/* Neon Trace SVG */}
                 {svgDim.w > 0 && (
                     <svg className="absolute inset-0 w-full h-full pointer-events-none rounded-full" style={{ zIndex: 10 }}>
                         <defs>
                             <linearGradient id="neonGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                 <stop offset="0%" stopColor="#3b82f6" /> {/* blue-500 */}
                                 <stop offset="50%" stopColor="#8b5cf6" /> {/* violet-500 */}
                                 <stop offset="100%" stopColor="#3b82f6" />
                             </linearGradient>
                         </defs>
                         {/* Static subtle border */}
                         <path d={neonPathD} fill="none" className="stroke-zinc-200 dark:stroke-zinc-700" strokeWidth="1" />
                         {/* Animated neon trace */}
                         <path
                             d={neonPathD}
                             fill="none"
                             stroke="url(#neonGradient)"
                             strokeWidth="2"
                             strokeLinecap="round"
                             pathLength="100"
                             style={{
                                 strokeDasharray: '30 70',
                                 animation: 'neon-trace 3s linear infinite'
                             }}
                         />
                     </svg>
                 )}

                 <div className="flex-1 flex items-center gap-2 md:gap-4 bg-zinc-50/80 dark:bg-zinc-800/80 rounded-full px-4 md:px-8 h-full ml-1 relative z-20">
                    <Utensils className="text-slate-400 hidden sm:block" size={24} />
                    <input 
                       className="w-full bg-transparent h-full outline-none text-lg md:text-xl text-slate-800 dark:text-white placeholder-slate-400 font-medium" 
                       placeholder={selectedImage ? "图片已就绪，添加描述..." : `吃了什么？ (${selectedDate})`}
                       value={inputText}
                       onChange={e => setInputText(e.target.value)}
                       onKeyDown={e => e.key === 'Enter' && handleAnalyzeAndAdd()}
                     />
                 </div>
                 
                 <div className="flex items-center gap-1 md:gap-4 pr-1 md:pr-3 relative z-20">
                     <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
                         const file = e.target.files?.[0];
                         if(file) {
                             const reader = new FileReader();
                             reader.onloadend = () => setSelectedImage(reader.result as string);
                             reader.readAsDataURL(file);
                         }
                     }} />
                     <button onClick={() => fileInputRef.current?.click()} className={`p-2 md:p-4 transition-colors ${selectedImage ? 'text-blue-500' : 'text-slate-400 hover:text-slate-600'}`}>
                         <Camera size={28} strokeWidth={1.5} />
                     </button>
                     <button 
                        onClick={handleAnalyzeAndAdd} 
                        disabled={isAnalyzing} 
                        className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 active:scale-95 disabled:opacity-70 disabled:hover:scale-100 transition-all duration-300"
                     >
                         {isAnalyzing ? <Loader2 className="animate-spin" size={24}/> : <Plus size={32} />}
                     </button>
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

                          <button onClick={() => handleRemoveFood(item.id)} className="self-center p-2 text-zinc-200 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100">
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
      <WorkoutCheckIn
        selectedActivities={selectedActivities}
        strengthSubtypes={strengthSubtypes}
        cardioSubtypes={cardioSubtypes}
        duration={duration}
        toggleActivity={toggleActivity}
        toggleSubtype={toggleSubtype}
        setDuration={setDuration}
        onSync={handleTrainingSync}
        onOpen={handleOpenActivityPanel}
      />
    </div>
  );
};

export default Tracker;