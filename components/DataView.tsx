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
  Maximize2,
  Sprout,
  ChevronLeft,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { Notification, NotificationType } from './Notification';

interface DataViewProps {
  userProfile: UserProfile;
  onBack: () => void;
}

const DataView: React.FC<DataViewProps> = ({ userProfile, onBack }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [jumpPage, setJumpPage] = useState('');
  const [pageSize, setPageSize] = useState(10);

  // State for the expansion modal
  const [modalData, setModalData] = useState<{ title: string; content: string } | null>(null);

  // Notification State
  const [notify, setNotify] = useState<{ msg: string; type: NotificationType; visible: boolean }>({
    msg: '',
    type: 'success',
    visible: false,
  });

  const showToast = (msg: string, type: NotificationType = 'success') => {
    setNotify({ msg, type, visible: true });
  };

  const closeToast = () => {
    setNotify(prev => ({ ...prev, visible: false }));
  };

  // Fetch online records on mount
  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await getDailyRecords();
      setRecords(data);
    } catch (error) {
      console.error("Fetch records failed", error);
      showToast('获取数据失败', 'error');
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
        // Correctly update state: filter out the deleted ID
        setRecords(prev => prev.filter(item => item.id !== id));
        
        // Safety check: if deleting the last item on the current page, go back one page
        const currentItemsLeft = currentRecords.length - 1;
        if (currentItemsLeft === 0 && currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
        
        showToast('记录已删除', 'success');
    } catch (error) {
        showToast('删除失败，请检查网络或权限', 'error');
    } finally {
        setIsDeleting(null);
    }
  };

  // Helper function to format date with weekday
  const formatDateWithWeekday = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr.replace(/-/g, '/'));
      if (isNaN(date.getTime())) return dateStr;

      const days = ['日', '一', '二', '三', '四', '五', '六'];
      const dayIndex = date.getDay();
      return `${dateStr} (星期${days[dayIndex]})`;
    } catch (e) {
      return dateStr;
    }
  };

  // --- Helper Component: Expandable Cell ---
  const ExpandableCell = ({ text, title, align = 'left', className = '' }: { text: string | number, title: string, align?: 'left' | 'right' | 'center', className?: string }) => {
    const strText = String(text || '');
    if (!strText || strText === '0' || strText === '无记录') {
        return <span className={`text-slate-400 dark:text-zinc-600 ${className}`}>{strText || '-'}</span>;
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
        <div className="absolute bottom-[-6px] right-[-6px] opacity-0 group-hover:opacity-100 transition-all duration-200">
           <svg width="10" height="10" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 0V8H0L8 0Z" className="fill-blue-500 dark:fill-blue-400"/>
           </svg>
        </div>
      </div>
    );
  };

  const totalPages = Math.ceil(records.length / pageSize);
  const currentRecords = records.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="w-full md:w-[95%] max-w-[1600px] mx-auto min-h-screen md:min-h-0 bg-white md:bg-transparent dark:bg-black/20 p-6 md:p-10 transition-all flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <Notification 
        message={notify.msg}
        type={notify.type}
        isVisible={notify.visible}
        onClose={closeToast}
      />

      {modalData && (
        <div className="fixed inset-0 z-[9999] flex items-end md:items-center justify-center md:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div 
                className="bg-white dark:bg-zinc-900 w-full max-w-2xl rounded-t-[2rem] md:rounded-[2rem] shadow-2xl flex flex-col max-h-[80vh] animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:zoom-in-95 duration-300 border border-transparent dark:border-zinc-800"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-8 border-b border-slate-100 dark:border-zinc-800">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                        <Maximize2 size={24} className="text-blue-500"/>
                        {modalData.title}
                    </h3>
                    <button 
                        onClick={() => setModalData(null)}
                        className="p-3 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 rounded-full transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>
                <div className="p-8 overflow-y-auto custom-scrollbar">
                    <p className="text-slate-600 dark:text-zinc-300 leading-relaxed text-xl whitespace-pre-wrap break-words">
                        {modalData.content.split('，').join('，\n')}
                    </p>
                </div>
                <div className="p-6 border-t border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 rounded-b-[2rem] flex justify-end">
                    <button 
                        onClick={() => setModalData(null)}
                        className="px-8 py-3 bg-slate-800 dark:bg-white text-white dark:text-black rounded-xl font-medium hover:bg-slate-700 dark:hover:bg-zinc-200 transition-colors text-lg"
                    >
                        关闭
                    </button>
                </div>
            </div>
            <div className="absolute inset-0 -z-10" onClick={() => setModalData(null)}></div>
        </div>
      )}

      <div className="flex items-center gap-6 mb-8">
        <button 
          onClick={onBack}
          className="p-4 -ml-2 text-slate-400 hover:text-slate-800 dark:text-zinc-500 dark:hover:text-white rounded-full hover:bg-white dark:hover:bg-zinc-800 hover:shadow-sm transition-all bg-white/0"
        >
          <ArrowLeft size={32} />
        </button>
        <div>
           <h1 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-white">在线数据总表</h1>
           <p className="text-slate-500 dark:text-zinc-400 text-base font-medium mt-1">TableStore: calorie_record (每日汇总)</p>
        </div>
      </div>

      <div className="space-y-6 flex-1 flex flex-col">
        <div className="glass-panel rounded-[2.5rem] overflow-hidden border border-white/60 dark:border-white/5 shadow-sm flex-1 flex flex-col min-h-0 relative">
           {loading && (
             <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/60 dark:bg-black/60 backdrop-blur-sm">
                <Loader2 className="animate-spin text-blue-600" size={64} />
             </div>
           )}
           
           <div className="overflow-auto custom-scrollbar flex-1 rounded-[2.5rem]">
             <table className="w-full text-left border-collapse min-w-[1400px]">
               <thead className="sticky top-0 z-20">
                 <tr className="border-b border-slate-100 dark:border-zinc-800 bg-slate-50/95 dark:bg-zinc-900/95 backdrop-blur-sm text-sm font-bold text-slate-500 dark:text-zinc-500 uppercase tracking-wider">
                   <th className="sticky left-0 top-0 z-30 bg-slate-50 dark:bg-zinc-900 p-4 whitespace-nowrap min-w-[220px] shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)] border-r border-slate-100 dark:border-zinc-800">
                     <div className="flex items-center gap-3"><Clock size={16}/> 日期 (主键)</div>
                   </th>
                   <th className="p-4 whitespace-nowrap"><div className="flex items-center gap-3"><Scale size={16}/> 体重(kg)</div></th>
                   <th className="p-4 whitespace-nowrap"><div className="flex items-center gap-3"><Dumbbell size={16}/> 训练状态</div></th>
                   <th className="p-4 whitespace-nowrap"><div className="flex items-center gap-3"><Timer size={16}/> 训练时长(min)</div></th>
                   <th className="p-4 whitespace-nowrap"><div className="flex items-center gap-3"><Utensils size={16}/> 食物摘要</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><Flame size={16}/> 每日热量汇总</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><Zap size={16}/> 每日蛋白 (Blue)</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><Activity size={16}/> 每日碳水 (Amber)</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><Sprout size={16}/> 每日纤维 (Emerald)</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><Droplets size={16}/> 每日脂肪 (Rose)</div></th>
                   <th className="p-4 text-right whitespace-nowrap"><div className="flex items-center justify-end gap-3"><TrendingDown size={16}/> 热量缺口</div></th>
                   <th className="p-4 text-center whitespace-nowrap bg-slate-50 dark:bg-zinc-900 z-20 sticky right-0 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.05)] border-l border-slate-100 dark:border-zinc-800">操作</th>
                 </tr>
               </thead>
               
               {/* 核心修复点：使用安全的条件渲染分离 tbody 和 空状态 */}
               {records.length > 0 ? (
                 <tbody className="text-base text-slate-700 dark:text-zinc-300 divide-y divide-slate-50 dark:divide-zinc-800/50">
                   {currentRecords.map((item) => (
                     <tr key={item.id} className="hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-colors group">
                        <td className="sticky left-0 z-10 p-4 whitespace-nowrap font-bold text-slate-800 dark:text-zinc-200 bg-white dark:bg-black group-hover:bg-blue-50 dark:group-hover:bg-zinc-900 transition-colors shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)] border-r border-slate-50 dark:border-zinc-800">
                          {formatDateWithWeekday(item.date)}
                        </td>
                        <td className="p-4 text-slate-600 dark:text-zinc-400 font-medium">{item.weight}</td>
                        <td className="p-4">
                            <ExpandableCell text={item.trainingStatus} title="训练状态" />
                        </td>
                        <td className="p-4 text-slate-600 dark:text-zinc-400 font-medium">{item.trainingDuration}</td>
                        <td className="p-4 max-w-[240px]">
                            <ExpandableCell text={item.foodLog?.map((f: any) => f.name).join('、') || '无记录'} title="食物摘要" className="text-slate-500 dark:text-zinc-400" />
                        </td>
                        <td className="p-4 max-w-[140px]">
                            <ExpandableCell text={item.totalCalories} title="热量摄入明细" align="right" className="font-bold text-orange-500 dark:text-orange-400 text-lg" />
                        </td>
                        <td className="p-4 max-w-[140px]">
                            <ExpandableCell text={item.totalProtein} title="蛋白质摄入明细" align="right" className="text-blue-600 dark:text-blue-400 font-medium" />
                        </td>
                        <td className="p-4 max-w-[140px]">
                            <ExpandableCell text={item.totalCarbs} title="碳水摄入明细" align="right" className="text-amber-500 dark:text-amber-400 font-medium" />
                        </td>
                        <td className="p-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {item.totalFiber ? Number(item.totalFiber).toFixed(1) : '0.0'}g
                        </td>
                        <td className="p-4 max-w-[140px]">
                            <ExpandableCell text={item.totalFat} title="脂肪摄入明细" align="right" className="text-rose-500 dark:text-rose-400 font-medium" />
                        </td>
                        <td className={`p-4 text-right font-bold text-lg ${Number(item.calorieDeficit) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>{item.calorieDeficit}</td>
                        <td className="p-4 text-center sticky right-0 z-10 bg-white dark:bg-black group-hover:bg-blue-50 dark:group-hover:bg-zinc-900 transition-colors shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.05)] border-l border-slate-50 dark:border-zinc-800">
                          <button 
                              onClick={() => handleDelete(item.id, item.date)}
                              disabled={isDeleting === item.id}
                              className="p-3 text-slate-300 dark:text-zinc-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                              title="删除该条记录"
                          >
                              {isDeleting === item.id ? <Loader2 size={20} className="animate-spin" /> : <Trash2 size={20} />}
                          </button>
                        </td>
                     </tr>
                   ))}
                 </tbody>
               ) : (
                 !loading && (
                   <tbody>
                     <tr>
                       <td colSpan={12} className="p-24 text-center text-slate-400 dark:text-zinc-600">
                          <div className="flex flex-col items-center gap-4">
                             <Target size={64} className="opacity-20" />
                             <p className="text-lg">暂无汇总数据</p>
                          </div>
                       </td>
                     </tr>
                   </tbody>
                 )
               )}
             </table>
           </div>

           {records.length > 0 && (
             <div className="p-4 md:p-6 border-t border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 flex flex-col md:flex-row items-center justify-start gap-6">
               <div className="flex items-center gap-4">
                 <div className="text-slate-500 dark:text-zinc-400 text-sm font-medium">
                   共 {records.length} 条
                 </div>
                 <div className="relative">
                   <select
                     value={pageSize}
                     onChange={(e) => {
                       setPageSize(Number(e.target.value));
                       setCurrentPage(1);
                     }}
                     className="appearance-none bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 text-sm rounded-lg pl-3 pr-8 py-1.5 outline-none focus:border-blue-500 transition-colors cursor-pointer"
                   >
                     <option value={10}>10 条/页</option>
                     <option value={20}>20 条/页</option>
                     <option value={50}>50 条/页</option>
                     <option value={100}>100 条/页</option>
                   </select>
                   <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                 </div>
               </div>
               
               <div className="flex items-center gap-1">
                 <button 
                   onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                   disabled={currentPage === 1}
                   className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                 >
                   <ChevronLeft size={18} />
                 </button>
                 
                 {getPageNumbers().map((page, index) => (
                   <React.Fragment key={index}>
                     {page === '...' ? (
                       <span className="px-2 text-slate-400">...</span>
                     ) : (
                       <button
                         onClick={() => setCurrentPage(page as number)}
                         className={`min-w-[32px] h-8 rounded-lg text-sm font-medium transition-colors ${
                           currentPage === page 
                             ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                             : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                         }`}
                       >
                         {page}
                       </button>
                     )}
                   </React.Fragment>
                 ))}
                 
                 <button 
                   onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                   disabled={currentPage === totalPages || totalPages === 0}
                   className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                 >
                   <ChevronRight size={18} />
                 </button>
               </div>
               
               <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-400">
                 <span>前往</span>
                 <input 
                   type="number" 
                   value={jumpPage}
                   onChange={e => setJumpPage(e.target.value)}
                   onKeyDown={e => {
                     if (e.key === 'Enter') {
                       const page = parseInt(jumpPage);
                       if (!isNaN(page) && page >= 1 && page <= totalPages) {
                         setCurrentPage(page);
                         setJumpPage('');
                       }
                     }
                   }}
                   className="w-14 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-center outline-none focus:border-blue-500 transition-colors pr-1"
                   min={1}
                   max={totalPages}
                 />
                 <span>页</span>
                 <button 
                   onClick={() => {
                     const page = parseInt(jumpPage);
                     if (!isNaN(page) && page >= 1 && page <= totalPages) {
                       setCurrentPage(page);
                       setJumpPage('');
                     }
                   }}
                   disabled={!jumpPage}
                   className="ml-2 px-3 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-medium hover:bg-slate-50 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                 >
                   确定
                 </button>
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default DataView;