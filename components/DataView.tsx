import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { getDailyRecords } from '../services/tableStoreService';
import { 
  ArrowLeft, 
  Clock, 
  Utensils, 
  Flame, 
  Zap, 
  Activity, 
  Droplets, 
  Target,
  Scale,
  Dumbbell,
  Timer,
  TrendingDown,
  Loader2
} from 'lucide-react';

interface DataViewProps {
  userProfile: UserProfile;
  onBack: () => void;
}

const DataView: React.FC<DataViewProps> = ({ userProfile, onBack }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch online records on mount
  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const data = await getDailyRecords();
        setRecords(data);
      } catch (error) {
        console.error("Fetch records failed", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  // Helper Stats (Just for visual, using passed userProfile for targets reference if needed)
  const InfoCard = ({ icon: Icon, label, value, color }: any) => (
      <div className="glass-panel p-4 rounded-2xl flex items-center gap-4 bg-white/50">
          <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-opacity-100`}>
              <Icon size={20} className={color.replace('bg-', 'text-')} />
          </div>
          <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{label}</p>
              <p className="text-lg font-bold text-slate-800">{value}</p>
          </div>
      </div>
  );

  return (
    // Outer Wrapper
    <div className="w-full md:w-[95%] max-w-[1400px] mx-auto min-h-screen md:min-h-0 bg-white md:bg-transparent p-5 md:p-8 transition-all flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button 
          onClick={onBack}
          className="p-3 -ml-2 text-slate-400 hover:text-slate-800 rounded-full hover:bg-white hover:shadow-sm transition-all bg-white/0"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
           <h1 className="text-2xl md:text-3xl font-bold text-slate-800">在线数据总表</h1>
           <p className="text-slate-500 text-sm font-medium">TableStore: calorie_record (每日汇总)</p>
        </div>
      </div>

      <div className="space-y-6 flex-1 flex flex-col">
        
        {/* Section 1: User Context */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <InfoCard 
                icon={Scale} 
                label="当前设定体重" 
                value={`${userProfile.weight} kg`}
                color="bg-indigo-500" 
            />
            <InfoCard 
                icon={Target} 
                label="目标热量" 
                value={`${userProfile.targetCalories} kcal`}
                color="bg-orange-500" 
            />
        </div>

        {/* Section 3: Detailed Table */}
        <div className="glass-panel rounded-[2rem] overflow-hidden border border-white/60 shadow-sm flex-1 flex flex-col min-h-0 relative">
           {loading && (
             <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm">
                <Loader2 className="animate-spin text-blue-600" size={48} />
             </div>
           )}
           
           <div className="overflow-auto custom-scrollbar flex-1 rounded-[2rem]">
             <table className="w-full text-left border-collapse min-w-[1200px]">
               <thead className="sticky top-0 z-20">
                 <tr className="border-b border-slate-100 bg-slate-50/95 backdrop-blur-sm text-xs font-bold text-slate-500 uppercase tracking-wider">
                   {/* 1. Time (Sticky Left & Top) */}
                   <th className="sticky left-0 top-0 z-30 bg-slate-50 p-5 whitespace-nowrap min-w-[120px] shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)] border-r border-slate-100">
                     <div className="flex items-center gap-2"><Clock size={14}/> 日期 (主键)</div>
                   </th>
                   <th className="p-5 whitespace-nowrap"><div className="flex items-center gap-2"><Scale size={14}/> 体重(kg)</div></th>
                   <th className="p-5 whitespace-nowrap"><div className="flex items-center gap-2"><Dumbbell size={14}/> 训练状态</div></th>
                   <th className="p-5 whitespace-nowrap"><div className="flex items-center gap-2"><Timer size={14}/> 训练时长(min)</div></th>
                   <th className="p-5 whitespace-nowrap"><div className="flex items-center gap-2"><Utensils size={14}/> 食物摘要</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Flame size={14}/> 总热量摄入</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Zap size={14}/> 总蛋白</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Activity size={14}/> 总碳水</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Droplets size={14}/> 总脂肪</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><TrendingDown size={14}/> 热量缺口</div></th>
                 </tr>
               </thead>
               <tbody className="text-sm text-slate-700 divide-y divide-slate-50">
                 {records.map((item) => (
                   <tr key={item.record_time} className="hover:bg-blue-50/30 transition-colors group">
                      {/* Sticky Left Date */}
                      <td className="sticky left-0 z-10 p-5 font-bold text-slate-800 bg-white group-hover:bg-blue-50 transition-colors shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)] border-r border-slate-50">
                        {item.record_time}
                      </td>
                      <td className="p-5 text-slate-600">{item.weight}</td>
                      <td className="p-5 text-slate-600 max-w-[150px] truncate" title={item.training_status}>{item.training_status}</td>
                      <td className="p-5 text-slate-600">{item.training_duration}</td>
                      <td className="p-5 text-slate-500 max-w-[200px] truncate" title={item.food_name}>{item.food_name}</td>
                      <td className="p-5 text-right font-bold text-orange-500">{item.calorie_intake}</td>
                      <td className="p-5 text-right text-slate-500">{item.protein_intake}g</td>
                      <td className="p-5 text-right text-slate-500">{item.carbohydrate_intake}g</td>
                      <td className="p-5 text-right text-slate-500">{item.fat_intake}g</td>
                      <td className={`p-5 text-right font-bold ${item.calorie_deficit >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>{item.calorie_deficit}</td>
                   </tr>
                 ))}
                 {records.length === 0 && !loading && (
                   <tr>
                     <td colSpan={10} className="p-20 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-3">
                           <Target size={48} className="opacity-20" />
                           <p>暂无汇总数据</p>
                        </div>
                     </td>
                   </tr>
                 )}
               </tbody>
             </table>
           </div>
        </div>
      </div>
    </div>
  );
};

export default DataView;