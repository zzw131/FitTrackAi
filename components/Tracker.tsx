import React, { useState, useMemo, useRef, useEffect } from 'react';
import { UserProfile, FoodItem } from '../types';
import { analyzeFoodText, analyzeFoodImage } from '../services/geminiService';
import { generateCSVAndDownload } from '../services/syncService';
// ✅ 修改 1：引入 deleteFoodDetail 接口
import { addFoodDetail, getFoodDetails, clearFoodDetails, syncDailySummary, deleteFoodDetail } from '../services/apiService';
import DataView from './DataView';
import { 
  Plus, 
  Trash2, 
  Utensils, 
  Loader2,
  ChevronUp,
  Activity,
  Zap,
  Droplets,
  Download,
  Flame,
  Camera,
  ChevronLeft,
  X,
  Table2,
  CheckCircle2,
  AlertCircle,
  CloudUpload,
  Send
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface TrackerProps {
  isGuest: boolean;
  userProfile: UserProfile;
  foodLog: FoodItem[];
  onAddFood: (item: FoodItem) => void;
  onRemoveFood: (id: string) => void;
  onClearLog: () => void;
  onResetProfile: () => void;
  onBack: () => void;
}

const Tracker: React.FC<TrackerProps> = ({ isGuest, userProfile, foodLog, onAddFood, onRemoveFood, onClearLog, onResetProfile, onBack }) => {
  const [otsFoodLog, setOtsFoodLog] = useState<FoodItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [viewMode, setViewMode] = useState<'tracker' | 'data'>('tracker');
  const [statusMsg, setStatusMsg] = useState<{type: 'success'|'error', text: string} | null>(null);

  // 初始化加载数据
  const loadData = async () => {
    if (isGuest) {
        setOtsFoodLog(foodLog);
        return;
    }
    setLoadingData(true);
    try {
      const data = await getFoodDetails();
      setOtsFoodLog(data);
    } catch (error) {
      console.error("加载数据失败", error);
      showToast('error', '云端数据加载失败');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isGuest) {
      setOtsFoodLog(foodLog);
    } else {
      loadData();
    }
  }, [isGuest, foodLog]);

  const showToast = (type: 'success'|'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Calculate totals (sum) for display
  const totals = useMemo(() => {
    return otsFoodLog.reduce((acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [otsFoodLog]);

  const remainingCalories = Math.max(0, userProfile.targetCalories - totals.calories);

  // ✅ 修改 2：新增处理删除的函数
  const handleDeleteItem = async (id: string) => {
    // 情况A：访客模式 (只删本地，调用父组件传下来的方法)
    if (isGuest) {
        onRemoveFood(id);
        showToast('success', '已删除 (本地)');
        return;
    }

    // 情况B：管理员模式 (调用后端API删数据库)
    if (!window.confirm("确定要从云端数据库删除这条记录吗？")) return;

    try {
        // 1. 调用后端接口
        await deleteFoodDetail(id);
        
        // 2. 更新本地显示 (乐观更新，不用重新加载整个列表，体验更好)
        setOtsFoodLog(prev => prev.filter(item => item.id !== id));
        
        showToast('success', '删除成功');
    } catch (error) {
        console.error("删除失败", error);
        showToast('error', '删除失败，请检查网络');
    }
  };
  
  // 处理分析并添加 (支持一次多个食物)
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

      // result.items 是一个数组
      if (!result.items || result.items.length === 0) {
        throw new Error("未识别到有效的食物信息");
      }

      // 2. 遍历并添加每条记录
      for (const item of result.items) {
        const newItem: FoodItem = {
            id: isGuest ? Date.now().toString() + Math.random() : "", 
            timestamp: Date.now(),
            ...item
        };

        if (isGuest) {
            onAddFood(newItem);
        } else {
            // 写入后端明细表
            await addFoodDetail(newItem);
        }
      }

      if (isGuest) {
         showToast('success', `已添加 ${result.items.length} 条记录 (本地)`);
      } else {
         showToast('success', `已添加 ${result.items.length} 条记录 (云端)`);
         // 注意：这里只添加明细，不自动同步汇总，需用户点击同步按钮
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

  // --- 手动同步逻辑 (Aggregation & Sync) ---
  const handleManualSync = async () => {
    if (isGuest) {
        showToast('error', '访客模式不支持同步到在线总表');
        return;
    }
    
    if (otsFoodLog.length === 0) {
        showToast('error', '今日暂无记录，无需同步');
        return;
    }

    setIsSyncing(true);
    try {
        // 1. 拼接数据 (用中文逗号分隔)
        const foodNames = otsFoodLog.map(f => f.name || "").join('，');
        const caloriesStr = otsFoodLog.map(f => f.calories).join('，');
        const proteinStr = otsFoodLog.map(f => f.protein).join('，');
        const carbsStr = otsFoodLog.map(f => f.carbs).join('，');
        const fatStr = otsFoodLog.map(f => f.fat).join('，');

        // 2. 调用后端同步接口
        await syncDailySummary(userProfile, {
            food_name: foodNames,
            calorie_intake: caloriesStr,
            protein_intake: proteinStr,
            carbohydrate_intake: carbsStr,
            fat_intake: fatStr
        });

        showToast('success', '已成功汇总并同步到在线总表！');
    } catch (error) {
        console.error("同步失败", error);
        showToast('error', '同步失败，请检查网络');
    } finally {
        setIsSyncing(false);
    }
  };

  // Handle Clear All Table
  const handleClearAll = async () => {
    const confirmMsg = isGuest 
        ? "确定要清空今日本地记录吗？" 
        : "确定要清空今日所有记录吗？此操作将删除云端明细。";
    
    if (!window.confirm(confirmMsg)) return;
    
    setIsAnalyzing(true);
    try {
        if (isGuest) {
            onClearLog();
            showToast('success', '已清空本地记录');
        } else {
            await clearFoodDetails();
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
      
      {statusMsg && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[999] px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${statusMsg.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
           {statusMsg.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
           <span className="font-medium">{statusMsg.text}</span>
        </div>
      )}

      <div className="p-5 pb-48 md:p-0 md:pb-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 md:mb-8 gap-4 md:gap-0">
          <div className="w-full md:w-auto">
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
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight">今日概览</h1>
            </div>
            {isGuest && <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded ml-2">访客模式</span>}
          </div>
          
          <div className="w-full md:w-auto flex flex-wrap items-center justify-between md:justify-end gap-3 md:gap-4">
            <div className="flex gap-1">
                {/* Sync Button */}
                <button
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className={`p-3 rounded-full transition-all ${isSyncing ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                  title="同步汇总到在线总表"
                >
                  {isSyncing ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <CloudUpload size={20} />
                  )}
                </button>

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

            {!isGuest && (
                <button 
                onClick={() => setViewMode('data')}
                className="relative group flex items-center gap-2 pl-4 pr-5 py-3 bg-slate-900 text-white rounded-full transition-all duration-300 shadow-lg shadow-slate-900/20 hover:shadow-slate-900/40 hover:-translate-y-1 hover:scale-105 active:scale-95"
                title="查看在线数据总表"
                >
                <span className="absolute top-2 right-2 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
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
             <div className="relative w-56 h-56 min-w-[224px] min-h-[224px]">
               <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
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
             
             {/* Desktop Input Area (Hidden on Mobile) */}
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
                      placeholder={selectedImage ? "补充描述... (例如: 这是一碗小份的)" : "吃了什么？(例如: 2个鸡蛋, 1杯牛奶)"}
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

        {/* Mobile Input Bar (Fixed Bottom, High Z-Index, High Opacity) */}
        <div className="fixed bottom-0 left-0 right-0 z-[999] bg-white/95 backdrop-blur-xl border-t border-slate-200 p-3 pb-[calc(1rem+env(safe-area-inset-bottom,20px))] md:hidden transition-all duration-300 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            {selectedImage && (
                <div className="mb-3 flex items-center gap-3 bg-slate-100 p-2 rounded-xl animate-in fade-in slide-in-from-bottom-2">
                    <img src={selectedImage} className="h-12 w-12 rounded-lg object-cover" alt="Preview" />
                    <span className="text-xs text-slate-500 flex-1 truncate">已选择图片</span>
                    <button onClick={clearSelectedImage} className="p-1.5 bg-white rounded-full text-slate-400 hover:text-rose-500 shadow-sm"><X size={14}/></button>
                </div>
            )}
            
            <div className="flex items-center gap-3">
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-3 rounded-2xl transition-all active:scale-95 flex-shrink-0 ${selectedImage ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'}`}
                >
                    <Camera size={24} />
                </button>
                
                <div className="flex-1 bg-slate-100 rounded-2xl flex items-center px-4 py-3">
                    <input 
                        className="bg-transparent w-full outline-none text-base text-slate-800 placeholder-slate-400"
                        placeholder={selectedImage ? "补充描述..." : "吃了什么？"}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeAndAdd()}
                    />
                </div>

                <button 
                    onClick={handleAnalyzeAndAdd}
                    disabled={isAnalyzing || (!inputText.trim() && !selectedImage)}
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-blue-500/20 flex-shrink-0 ${(!inputText.trim() && !selectedImage) ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-600 text-white'}`}
                >
                    {isAnalyzing ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} className="ml-0.5" />}
                </button>
            </div>
        </div>

        {/* Food Log */}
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
              {[...otsFoodLog].reverse().map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between hover:bg-white/50 rounded-2xl transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-xl shadow-sm border border-slate-100 shrink-0">
                      🥣
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                         <p className="font-semibold text-slate-800 text-lg">{item.name}</p>
                         <span className="text-[10px] text-slate-300 font-mono whitespace-nowrap">{new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                      <div className="flex gap-3 mt-1 text-xs font-medium text-slate-500 flex-wrap">
                        <span className="flex items-center gap-1"><Flame size={10} className="text-orange-400" /> {item.calories}</span>
                        <span className="flex items-center gap-1"><Zap size={10} className="text-emerald-400" /> {item.protein}</span>
                        <span className="flex items-center gap-1"><Activity size={10} className="text-blue-400" /> {item.carbs}</span>
                        <span className="flex items-center gap-1"><Droplets size={10} className="text-rose-400" /> {item.fat}</span>
                      </div>
                    </div>
                  </div>
                  <button 
                    /* ✅ 修改 3：调用新的 handleDeleteItem，而不是 onRemoveFood */
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-100 md:opacity-0 group-hover:opacity-100"
                    title="删除记录"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Tracker;