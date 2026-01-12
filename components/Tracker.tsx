import React, { useState, useMemo, useRef, useEffect } from 'react';
import { UserProfile, FoodItem } from '../types';
import { analyzeFoodText, analyzeFoodImage } from '../services/geminiService';
import { generateCSVAndDownload } from '../services/syncService';
import { addFoodDetail, getFoodDetails, clearFoodDetails, syncDailySummary } from '../services/tableStoreService'; // 引入 OTS 服务
import DataView from './DataView';
import { 
  Plus, 
  Trash2, 
  Utensils, 
  Loader2,
  ChevronUp,
  RotateCcw,
  Activity,
  Zap,
  Droplets,
  Dumbbell,
  Timer,
  Download,
  Flame,
  Camera,
  ChevronLeft,
  X,
  Table2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface TrackerProps {
  isGuest: boolean; // 新增：是否为访客
  userProfile: UserProfile;
  foodLog: FoodItem[]; // 本地 Props 数据 (App state)
  onAddFood: (item: FoodItem) => void;
  onRemoveFood: (id: string) => void;
  onClearLog: () => void; // 新增：清空本地日志
  onResetProfile: () => void;
  onBack: () => void;
}

const Tracker: React.FC<TrackerProps> = ({ isGuest, userProfile, foodLog, onAddFood, onRemoveFood, onClearLog, onResetProfile, onBack }) => {
  // --- State for display ---
  // In Guest Mode, this mirrors `props.foodLog`. 
  // In Admin Mode, this mirrors TableStore data.
  const [otsFoodLog, setOtsFoodLog] = useState<FoodItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [viewMode, setViewMode] = useState<'tracker' | 'data'>('tracker');
  
  // Status Toast State
  const [statusMsg, setStatusMsg] = useState<{type: 'success'|'error', text: string} | null>(null);

  // 初始化加载数据
  const loadData = async () => {
    if (isGuest) {
        // 访客模式：直接使用 Props 中的本地数据
        setOtsFoodLog(foodLog);
        return;
    }

    // 管理员模式：从 OTS 加载
    setLoadingData(true);
    try {
      const data = await getFoodDetails();
      setOtsFoodLog(data);
    } catch (error) {
      console.error("加载数据失败", error);
      showToast('error', '云端数据加载失败，请检查网络');
    } finally {
      setLoadingData(false);
    }
  };

  // 监听模式变化或本地数据变化(访客模式下)
  useEffect(() => {
    if (isGuest) {
      setOtsFoodLog(foodLog);
    } else {
      loadData();
    }
  }, [isGuest, foodLog]); // 当 foodLog 变化时(由 onAddFood 触发)，如果是访客模式，自动更新显示

  // 显示提示 helper
  const showToast = (type: 'success'|'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Calculate totals from current displayed log
  const totals = useMemo(() => {
    return otsFoodLog.reduce((acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [otsFoodLog]);

  const remainingCalories = Math.max(0, userProfile.targetCalories - totals.calories);
  
  // Unified handler for analysis & Add
  const handleAnalyzeAndAdd = async () => {
    if (!inputText.trim() && !selectedImage) return;

    setIsAnalyzing(true);
    try {
      let result;
      
      // 1. AI Analysis
      if (selectedImage) {
        result = await analyzeFoodImage(selectedImage, inputText);
      } else {
        result = await analyzeFoodText(inputText);
      }

      // 如果是访客，生成临时 ID，否则 ID 由 OTS 处理（或这里生成时间戳ID也行）
      const newItem: FoodItem = {
        id: isGuest ? Date.now().toString() : "", 
        timestamp: Date.now(),
        ...result
      };
      
      if (isGuest) {
        // --- 访客模式 ---
        // 仅更新本地状态 (App -> localStorage)
        onAddFood(newItem);
        showToast('success', '记录已添加 (本地缓存)');
      } else {
        // --- 管理员模式 ---
        // 2. Write to TableStore (today_food_detail)
        await addFoodDetail(newItem);
        
        // 3. Auto Sync Summary (calorie_record)
        await syncDailySummary(userProfile);
        
        showToast('success', '记录添加成功，已自动同步汇总表！');

        // 4. Refresh List from Cloud
        await loadData();
      }
      
      // Cleanup
      setInputText("");
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

    } catch (err: any) {
      console.error(err);
      showToast('error', `操作失败: ${err.message || '未知错误'}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle Clear All Table
  const handleClearAll = async () => {
    const confirmMsg = isGuest 
        ? "确定要清空今日本地记录吗？" 
        : "确定要清空今日所有记录吗？此操作将同步删除云端数据。";
    
    if (!window.confirm(confirmMsg)) return;
    
    setIsAnalyzing(true); // Reuse loading state
    try {
        if (isGuest) {
            onClearLog(); // Clear local storage
            showToast('success', '已清空本地记录');
        } else {
            await clearFoodDetails();
            // Clear summary as well or update it to 0? 
            await syncDailySummary(userProfile); 
            await loadData();
            showToast('success', '已清空云端今日记录');
        }
    } catch (err: any) {
        showToast('error', '清空失败，请重试');
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("图片太大，请上传 5MB 以内的图片");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExport = () => {
    if (otsFoodLog.length === 0) {
      showToast('error', "今日暂无记录可导出");
      return;
    }
    // 简单导出 CSV 逻辑保留
    generateCSVAndDownload(otsFoodLog);
  };

  const MacroCard = ({ icon: Icon, label, current, target, colorClass, barColor }: any) => {
    const pct = Math.min((current / target) * 100, 100);
    const shortLabel = label.split(' ')[0];

    return (
      <div className="glass-panel p-4 rounded-[2rem] flex flex-col items-center relative overflow-hidden group hover:shadow-md transition-all duration-300 border-white/60">
        <div className={`mb-3 p-3 rounded-2xl ${colorClass} bg-opacity-30 backdrop-blur-sm shadow-sm`}>
             <Icon size={20} />
        </div>
        <div className="flex-1 w-full flex items-center justify-center py-2">
           <div className="h-28 w-10 bg-slate-100 rounded-[1rem] relative overflow-hidden flex items-end shadow-inner">
              <div
                className={`w-full rounded-[1rem] ${barColor} transition-all duration-1000 ease-out`}
                style={{ height: `${pct}%` }}
              ></div>
           </div>
        </div>
        <div className="mt-3 text-center">
          <div className="flex items-baseline justify-center gap-1">
             <span className="text-xl font-bold text-slate-800">{Math.round(current)}</span>
             <span className="text-xl font-bold text-slate-800">/</span>
             <span className="text-xs text-slate-400 font-bold">{target}</span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">{shortLabel}</p>
        </div>
      </div>
    );
  };

  const chartData = [
    { name: '蛋白质', value: totals.protein, color: '#34d399' }, 
    { name: '碳水', value: totals.carbs, color: '#60a5fa' },
    { name: '脂肪', value: totals.fat, color: '#f87171' }, 
  ];
  
  const activeChartData = chartData.filter(d => d.value > 0);
  if (activeChartData.length === 0) activeChartData.push({ name: 'Empty', value: 1, color: '#e2e8f0' });

  // Render Data View if toggled
  if (viewMode === 'data') {
    return (
      <DataView 
        userProfile={userProfile} 
        onBack={() => setViewMode('tracker')} 
      />
    );
  }

  return (
    <div className="w-full md:w-[85%] max-w-7xl mx-auto min-h-screen md:min-h-0 bg-white md:bg-transparent md:p-8 transition-all relative">
      
      {/* Toast Notification */}
      {statusMsg && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${statusMsg.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
           {statusMsg.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
           <span className="font-medium">{statusMsg.text}</span>
        </div>
      )}

      <div className="p-5 pb-32 md:p-0 md:pb-0">
        {/* Header */}
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-1 ml-1">
              {new Date().toLocaleDateString('zh-CN', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h2>
            <div className="flex items-center gap-2">
              <button 
                type="button"
                onClick={onBack}
                className="relative z-10 p-2 text-slate-400 hover:text-slate-800 rounded-full transition-all hover:bg-slate-100 cursor-pointer"
                title="返回重新设置"
              >
                <ChevronLeft size={32} />
              </button>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">今日概览</h1>
            </div>
            {isGuest && <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded ml-2">访客模式</span>}
          </div>
          
          {/* Header Actions */}
          <div className="flex items-center gap-4">
            
            {/* Standard Utility Buttons */}
            <div className="flex gap-1">
                <button 
                onClick={handleExport}
                className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all"
                title="导出 CSV 记录"
                >
                <Download size={20} />
                </button>
                <button 
                onClick={handleClearAll} 
                className="p-3 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all"
                title={isGuest ? "清空本地记录" : "清空今日记录 (云端)"}
                >
                <Trash2 size={20} />
                </button>
            </div>

            {/* Special 'Online Table' Button - Only Visible to Admin */}
            {!isGuest && (
                <button 
                onClick={() => setViewMode('data')}
                className="relative group flex items-center gap-2 pl-4 pr-5 py-3 bg-slate-900 text-white rounded-full transition-all duration-300 shadow-lg shadow-slate-900/20 hover:shadow-slate-900/40 hover:-translate-y-1 hover:scale-105 active:scale-95"
                title="查看在线数据总表"
                >
                {/* Animated Live Indicator */}
                <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>

                <Table2 size={18} className="text-indigo-200 group-hover:text-white transition-colors" />
                <span className="font-bold text-sm tracking-wide bg-gradient-to-r from-indigo-200 to-white bg-clip-text text-transparent group-hover:text-white transition-all">
                    在线总表
                </span>
                </button>
            )}

          </div>
        </div>

        {/* Main Stats Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          
          {/* Calories Large Card */}
          <div className="glass-panel col-span-1 lg:col-span-1 rounded-[2.5rem] p-8 relative flex flex-col items-center justify-center min-h-[320px] shadow-sm">
             <div className="relative w-56 h-56">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={activeChartData}
                     cx="50%"
                     cy="50%"
                     innerRadius={80}
                     outerRadius={95}
                     paddingAngle={4}
                     dataKey="value"
                     stroke="none"
                     cornerRadius={8}
                     startAngle={90}
                     endAngle={-270}
                   >
                     {activeChartData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={entry.color} />
                     ))}
                   </Pie>
                 </PieChart>
               </ResponsiveContainer>
               
               <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <span className="text-5xl font-bold text-slate-800 tracking-tighter">{remainingCalories}</span>
                 <span className="text-sm text-slate-400 font-medium uppercase mt-1">剩余热量 (千卡)</span>
               </div>
             </div>
             
             <div className="mt-6 flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100/50 border border-slate-200/50">
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse"></span>
                  <p className="text-slate-500 text-xs font-medium">目标 (千卡): {userProfile.targetCalories}</p>
                </div>
             </div>
          </div>

          {/* Macros Grid & Desktop Input */}
          <div className="col-span-1 lg:col-span-2 flex flex-col gap-6">
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 h-full">
               <MacroCard 
                  icon={Flame} label="热量 (千卡)" current={totals.calories} target={userProfile.targetCalories} 
                  colorClass="bg-orange-100 text-orange-600" barColor="bg-orange-400"
                />
               <MacroCard 
                  icon={Zap} label="蛋白质 (克)" current={totals.protein} target={userProfile.targetProtein} 
                  colorClass="bg-emerald-100 text-emerald-600" barColor="bg-emerald-400"
                />
               <MacroCard 
                  icon={Activity} label="碳水 (克)" current={totals.carbs} target={userProfile.targetCarbs} 
                  colorClass="bg-blue-100 text-blue-600" barColor="bg-blue-400"
                />
               <MacroCard 
                  icon={Droplets} label="脂肪 (克)" current={totals.fat} target={userProfile.targetFat} 
                  colorClass="bg-rose-100 text-rose-600" barColor="bg-rose-400"
                />
             </div>
             
             {/* Desktop Input Area */}
             <div className="hidden md:flex relative items-end">
                 {selectedImage && (
                    <div className="absolute bottom-full left-0 mb-3 z-50 w-fit animate-in fade-in slide-in-from-bottom-2 zoom-in-95 duration-200">
                       <div className="relative group">
                          <img src={selectedImage} alt="Preview" className="h-40 w-auto rounded-2xl border-4 border-white shadow-xl object-cover" />
                          <button 
                            onClick={clearSelectedImage}
                            className="absolute -top-3 -right-3 bg-slate-800 text-white p-1.5 rounded-full shadow-lg hover:bg-rose-500 transition-all hover:scale-110"
                          >
                            <X size={16} />
                          </button>
                       </div>
                    </div>
                 )}

                 <div className="w-full glass-panel rounded-3xl p-2 pl-6 flex items-center gap-4 h-20 transition-all focus-within:ring-4 focus-within:ring-blue-100 relative z-20">
                    <Utensils size={20} className="text-slate-400" />
                    <input
                      type="text"
                      placeholder={selectedImage ? "补充描述... (例如: 这是一碗小份的)" : "吃了什么？(例如: 2个鸡蛋, 一碗牛肉面)"}
                      className="flex-1 bg-transparent text-lg text-slate-800 placeholder-slate-400 outline-none h-full"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeAndAdd()}
                    />
                    
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={handleImageSelect}
                    />

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isAnalyzing}
                        className={`p-3 rounded-xl transition-all ${selectedImage ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`}
                        title="拍照/选图"
                      >
                        <Camera size={24} />
                      </button>

                      <button 
                        onClick={handleAnalyzeAndAdd}
                        disabled={isAnalyzing || (!inputText.trim() && !selectedImage)}
                        className={`text-white h-14 w-14 rounded-2xl flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-slate-900/20 ${(!inputText.trim() && !selectedImage) ? 'bg-slate-300 opacity-50 cursor-not-allowed' : 'bg-slate-900 hover:bg-slate-800'}`}
                      >
                        {isAnalyzing ? <Loader2 className="animate-spin text-white" size={24} /> : <Plus size={28} strokeWidth={2.5} />}
                      </button>
                    </div>
                 </div>
             </div>
          </div>
        </div>

        {/* Food Log (From TableStore OR Local Props) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between ml-2">
             <h3 className="text-lg font-semibold text-slate-800">今日记录 {isGuest ? '(本地缓存)' : '(云端同步)'}</h3>
             {loadingData && <div className="flex items-center gap-2 text-xs text-slate-400"><Loader2 size={12} className="animate-spin"/> 同步中...</div>}
          </div>
          
          {otsFoodLog.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center text-slate-400 border-dashed border-slate-300">
              <p>暂无记录，请添加食物</p>
            </div>
          ) : (
            <div className="glass-panel rounded-[2rem] overflow-hidden p-2">
              {[...otsFoodLog].map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between hover:bg-white/50 rounded-2xl transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-xl shadow-sm border border-slate-100">
                      🥣
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                         <p className="font-semibold text-slate-800 text-lg">{item.name}</p>
                         <span className="text-[10px] text-slate-300 font-mono">{new Date(item.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <div className="flex gap-3 text-xs text-slate-500 font-medium mt-0.5">
                        <span className="text-emerald-600 font-bold">{item.calories} 千卡</span>
                        <span className="opacity-50">•</span>
                        <span>蛋: {item.protein}</span>
                        <span>碳: {item.carbs}</span>
                        <span>脂: {item.fat}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile Sticky Input */}
        <div className="md:hidden fixed bottom-6 left-4 right-4 z-50">
          <div className="relative w-full">
            {selectedImage && (
              <div className="absolute bottom-full left-0 mb-3 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
                <div className="relative">
                   <img src={selectedImage} alt="Preview" className="h-28 w-auto rounded-2xl border-4 border-white shadow-xl object-cover backdrop-blur-md" />
                   <button 
                     onClick={clearSelectedImage}
                     className="absolute -top-3 -right-3 bg-slate-800 text-white p-1.5 rounded-full shadow-lg"
                   >
                     <X size={14} />
                   </button>
                </div>
              </div>
            )}
            
            <div className="w-full glass-panel rounded-[2rem] p-2 pl-5 flex items-center gap-3 shadow-2xl shadow-black/10 backdrop-blur-3xl bg-white/80 relative z-20">
               <input
                type="text"
                placeholder={selectedImage ? "补充说明..." : "添加食物..."}
                className="flex-1 bg-transparent text-slate-800 placeholder-slate-400 outline-none h-14 text-lg"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeAndAdd()}
              />
              <div className="flex gap-1">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing}
                  className={`p-3 rounded-xl ${selectedImage ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'}`}
                >
                  <Camera size={24} />
                </button>
                <button 
                  onClick={handleAnalyzeAndAdd}
                  disabled={isAnalyzing || (!inputText.trim() && !selectedImage)}
                  className={`text-white h-12 w-12 rounded-[1.2rem] flex items-center justify-center shadow-lg transition-all ${(!inputText.trim() && !selectedImage) ? 'bg-slate-300' : 'bg-slate-900'}`}
                >
                  {isAnalyzing ? <Loader2 className="animate-spin" size={20} /> : <ChevronUp size={24} strokeWidth={3} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tracker;