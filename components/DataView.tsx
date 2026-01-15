import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { getDailyRecords, deleteDailyRecord } from '../services/apiService';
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
  Loader2,
  Trash2,
  X,
  Maximize2
} from 'lucide-react';

interface DataViewProps {
  userProfile: UserProfile;
  onBack: () => void;
}

const DataView: React.FC<DataViewProps> = ({ userProfile, onBack }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  // State for the expansion modal
  const [modalData, setModalData] = useState<{ title: string; content: string } | null>(null);

  // Fetch online records on mount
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

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleDelete = async (id: number, recordTime: string) => {
    if (!window.confirm(`确定要删除 ${recordTime} 的记录吗？此操作无法撤销。`)) {
        return;
    }

    setIsDeleting(id);
    try {
        await deleteDailyRecord(id);
        setRecords(prev => prev.filter(item => item.id !== id));
    } catch (error) {
        alert("删除失败，请检查网络或权限");
    } finally {
        setIsDeleting(null);
    }
  };

  // --- Helper Component: Expandable Cell ---
  // Renders truncated text with a hover effect triangle, clicks to open modal
  const ExpandableCell = ({ text, title, align = 'left', className = '' }: { text: string | number, title: string, align?: 'left' | 'right' | 'center', className?: string }) => {
    const strText = String(text || '');
    if (!strText || strText === '0' || strText === '无记录') {
        return <span className={`text-slate-400 ${className}`}>{strText || '-'}</span>;
    }

    return (
      <div 
        className={`group relative cursor-pointer w-full h-full flex items-center ${
            align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'
        }`}
        onClick={() => setModalData({ title, content: strText })}
        title="点击查看完整内容"
      >
        <div className={`truncate max-w-full ${className} ${align === 'right' ? 'text-right' : 'text-left'}`}>
            {strText}
        </div>
        
        {/* Corner Triangle Indicator (Blue) */}
        {/* Only visible on hover (desktop) or if needed. Using group-hover for cleaner look. */}
        <div className="absolute bottom-[-6px] right-[-6px] opacity-0 group-hover:opacity-100 transition-all duration-200">
           <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 0V8H0L8 0Z" fill="#3B82F6"/>
           </svg>
        </div>
      </div>
    );
  };

  return (
    // Outer Wrapper
    <div className="w-full md:w-[95%] max-w-[1400px] mx-auto min-h-screen md:min-h-0 bg-white md:bg-transparent p-5 md:p-8 transition-all flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Modal for Expanded Text */}
      {modalData && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div 
                className="bg-white w-full max-w-lg rounded-3xl shadow-2xl flex flex-col max-h-[80vh] animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <Maximize2 size={18} className="text-blue-500"/>
                        {modalData.title}
                    </h3>
                    <button 
                        onClick={() => setModalData(null)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <p className="text-slate-600 leading-relaxed text-lg whitespace-pre-wrap break-words">
                        {modalData.content.split('，').join('，\n')} {/* Hack: replace Chinese comma with comma+newline for better readability of lists */}
                    </p>
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex justify-end">
                    <button 
                        onClick={() => setModalData(null)}
                        className="px-6 py-2 bg-slate-800 text-white rounded-xl font-medium hover:bg-slate-700 transition-colors"
                    >
                        关闭
                    </button>
                </div>
            </div>
            {/* Click outside to close */}
            <div className="absolute inset-0 -z-10" onClick={() => setModalData(null)}></div>
        </div>
      )}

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
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Flame size={14}/> 每日热量汇总</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Zap size={14}/> 每日蛋白汇总</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Activity size={14}/> 每日碳水汇总</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><Droplets size={14}/> 每日脂肪汇总</div></th>
                   <th className="p-5 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-2"><TrendingDown size={14}/> 热量缺口</div></th>
                   <th className="p-5 text-center whitespace-nowrap bg-slate-50 z-20 sticky right-0 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.05)] border-l border-slate-100">操作</th>
                 </tr>
               </thead>
               <tbody className="text-sm text-slate-700 divide-y divide-slate-50">
                 {records.map((item) => (
                   <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                      {/* Sticky Left Date */}
                      <td className="sticky left-0 z-10 p-5 font-bold text-slate-800 bg-white group-hover:bg-blue-50 transition-colors shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)] border-r border-slate-50">
                        {item.record_time}
                      </td>
                      <td className="p-5 text-slate-600">{item.weight}</td>
                      
                      {/* Expandable: Training Status */}
                      <td className="p-5">
                          <ExpandableCell text={item.training_status} title="训练状态" />
                      </td>
                      
                      <td className="p-5 text-slate-600">{item.training_duration}</td>
                      
                      {/* Expandable: Food Name (Most important) */}
                      <td className="p-5 max-w-[200px]">
                          <ExpandableCell text={item.food_name} title="食物摘要" className="text-slate-500" />
                      </td>
                      
                      {/* Expandable: Intakes (Right Aligned) */}
                      <td className="p-5 max-w-[120px]">
                          <ExpandableCell text={item.calorie_intake} title="热量摄入明细" align="right" className="font-medium text-orange-500" />
                      </td>
                      <td className="p-5 max-w-[120px]">
                          <ExpandableCell text={item.protein_intake} title="蛋白质摄入明细" align="right" className="text-slate-500" />
                      </td>
                      <td className="p-5 max-w-[120px]">
                          <ExpandableCell text={item.carbohydrate_intake} title="碳水摄入明细" align="right" className="text-slate-500" />
                      </td>
                      <td className="p-5 max-w-[120px]">
                          <ExpandableCell text={item.fat_intake} title="脂肪摄入明细" align="right" className="text-slate-500" />
                      </td>
                      
                      <td className={`p-5 text-right font-bold ${Number(item.calorie_deficit) >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>{item.calorie_deficit}</td>
                      
                      {/* Delete Button (Sticky Right) */}
                      <td className="p-5 text-center sticky right-0 z-10 bg-white group-hover:bg-blue-50 transition-colors shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.05)] border-l border-slate-50">
                        <button 
                            onClick={() => handleDelete(item.id, item.record_time)}
                            disabled={isDeleting === item.id}
                            className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                            title="删除该条记录"
                        >
                            {isDeleting === item.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                        </button>
                      </td>
                   </tr>
                 ))}
                 {records.length === 0 && !loading && (
                   <tr>
                     <td colSpan={11} className="p-20 text-center text-slate-400">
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