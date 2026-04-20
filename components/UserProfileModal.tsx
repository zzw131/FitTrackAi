import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Camera, Save, Scale, Ruler, User as UserIcon, Loader2, 
  Calendar, Activity, ChevronDown, PenLine, Target, LogOut,
  Edit2, Check
} from 'lucide-react';
import { UserProfile, Gender, Goal } from '../types';
import { uploadAvatarFile } from '../services/apiService';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onUpdate: (profile: UserProfile) => void;
  onLogout?: () => void;
  isGuest?: boolean;
  totalRecordDays?: number;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onUpdate,
  onLogout,
  isGuest = false,
  totalRecordDays = 0
}) => {
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // 1. Username Inline Edit State (Scheme A)
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userProfile.username || '');

  // 2. Handle Username Save (Scheme A + Max 5 Chars)
  const handleSaveName = () => {
      const trimmedName = tempName.trim();
      if (trimmedName && trimmedName.length <= 5) {
          // Merge modified username into userProfile
          onUpdate({ ...userProfile, username: trimmedName });
          setIsEditingName(false);
      } else {
          // Show basic alert or just block (max 5 char limit)
          if(!trimmedName) alert("昵称不能为空");
          else alert("昵称不能超过5个字");
      }
  };

  // 3. FIX: Handle Avatar Change (Inject new logic)
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              // Merge base64 avatar into userProfile
              onUpdate({ ...userProfile, avatar: reader.result as string });
          };
          reader.readAsDataURL(file);
      }
  };
  
  // Editable Fields
  const [editWeight, setEditWeight] = useState<number>(0);
  const [editHeight, setEditHeight] = useState<number>(0);
  const [editAge, setEditAge] = useState<number>(0);
  const [editUsername, setEditUsername] = useState('');
  const [editGender, setEditGender] = useState<Gender>(Gender.MALE);
  const [editGoal, setEditGoal] = useState<Goal>(Goal.LOSE_WEIGHT);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setAvatarPreview(userProfile.avatar || null);
      setEditWeight(userProfile.weight);
      setEditHeight(userProfile.height);
      setEditAge(userProfile.age);
      setEditUsername(userProfile.username || '新用户');
      setEditGender(userProfile.gender);
      setEditGoal(userProfile.goal);
    }
  }, [isOpen, userProfile]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      try {
          const res = await uploadAvatarFile(file);
          if (res.success && res.url) {
              setAvatarPreview(res.url);
          }
      } catch (error) {
          console.error("Avatar upload error:", error);
          alert("头像上传失败");
      } finally {
          setIsUploading(false);
      }
    }
  };

  const handleSave = () => {
    onUpdate({
        ...userProfile,
        avatar: avatarPreview || userProfile.avatar,
        username: editUsername,
        weight: editWeight,
        height: editHeight,
        age: editAge,
        gender: editGender,
        goal: editGoal
    });
    onClose();
  };

  const currentAvatar = avatarPreview || userProfile.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=User";

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4 animate-in fade-in duration-300">
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-all" onClick={onClose}></div>
      
      {/* Main Card Container - Scale Up */}
      <div className="relative w-full max-w-[480px] bg-[#F5F5F7] dark:bg-[#1C1C1E] rounded-t-[32px] md:rounded-[32px] shadow-2xl border border-white/20 dark:border-white/5 overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:zoom-in-95 duration-300">
        
        {/* Close Button */}
        <button onClick={onClose} className="absolute top-5 right-5 p-3 text-slate-400 hover:text-slate-800 dark:text-zinc-500 dark:hover:text-white transition-colors z-50">
             <X size={24} />
        </button>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-8 pt-12 pb-8">
            
            {/* Avatar & Name Section */}
            <div className="flex flex-col items-center mb-10">
                {/* Refactored Avatar Block */}
                <div className="relative h-32 w-32 rounded-full group mb-6">
                    <img src={userProfile.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=User"} className="w-full h-full rounded-full object-cover bg-zinc-100 border-[5px] border-white dark:border-[#2C2C2E] shadow-lg" />
                    {/* Hidden File Input */}
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleAvatarChange} />
                    {/* Camera Overlay */}
                    <button onClick={() => fileInputRef.current?.click()} className="absolute inset-0 bg-slate-900/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera size={24} />
                    </button>
                </div>

                <div className="relative flex items-center justify-center w-full">
                    {isEditingName ? (
                        <div className="flex items-center gap-2">
                            <input 
                                type="text" 
                                value={tempName} 
                                onChange={e => setTempName(e.target.value)}
                                maxLength={5}
                                className="bg-white dark:bg-zinc-800 text-center text-xl font-bold text-slate-900 dark:text-white outline-none border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1"
                                autoFocus
                            />
                            <button onClick={handleSaveName} className="p-1 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-full">
                                <Check size={20} />
                            </button>
                            <button onClick={() => setIsEditingName(false)} className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-full">
                                <X size={20} />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditingName(true)}>
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">{userProfile.username || '新用户'}</h2>
                            <Edit2 size={18} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                    )}
                </div>
                <div className="text-sm font-medium text-slate-400 dark:text-zinc-500 mt-2">FitTrack 专属会员</div>
            </div>

            {/* Streak Card - iOS Widget Style */}
            <div className="w-full bg-[#FFF4E5] dark:bg-orange-500/10 rounded-[24px] p-6 flex items-center justify-between mb-6 border border-orange-100 dark:border-transparent">
                <div className="flex items-center gap-5">
                    <div className="w-12 h-12 bg-white dark:bg-orange-500/20 rounded-[16px] flex items-center justify-center text-orange-500 shadow-sm">
                        <Calendar size={24} strokeWidth={2.5} />
                    </div>
                    <div>
                        <div className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-1">坚持记录</div>
                        <div className="text-3xl font-black text-slate-800 dark:text-white leading-none">
                            {totalRecordDays} <span className="text-sm font-bold text-slate-400 dark:text-zinc-500 font-sans">天</span>
                        </div>
                    </div>
                </div>
                <Activity className="text-orange-200 dark:text-orange-500/20" size={40} />
            </div>

            {/* Information Grid (2x2) */}
            <div className="grid grid-cols-2 gap-4 mb-10">
                
                {/* 1. Basic Info (Gender & Age) */}
                <div className="col-span-1 bg-white dark:bg-[#2C2C2E] rounded-[24px] p-5 flex flex-col justify-between h-36 shadow-sm border border-slate-50 dark:border-black/20">
                     <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase">
                        <UserIcon size={14} /> 基本信息
                     </div>
                     <div className="flex items-end gap-3 mt-auto">
                        <select 
                           value={editGender} 
                           onChange={e => setEditGender(e.target.value as Gender)}
                           className="bg-transparent outline-none appearance-none font-bold text-2xl text-slate-800 dark:text-white cursor-pointer w-auto p-0 border-none"
                        >
                           <option value={Gender.MALE}>男</option>
                           <option value={Gender.FEMALE}>女</option>
                        </select>
                        
                        {/* Divider */}
                        <div className="w-px h-6 bg-slate-200 dark:bg-zinc-700 mb-1.5"></div>

                        <div className="flex items-baseline gap-1">
                            <input 
                                type="number" 
                                value={editAge} 
                                onChange={e => setEditAge(Number(e.target.value))}
                                className="w-16 bg-transparent text-2xl font-bold text-slate-800 dark:text-white outline-none p-0 text-center"
                            />
                            <span className="text-sm text-slate-400 font-bold whitespace-nowrap">岁</span>
                        </div>
                     </div>
                </div>

                {/* 2. Height */}
                <div className="col-span-1 bg-white dark:bg-[#2C2C2E] rounded-[24px] p-5 flex flex-col justify-between h-36 shadow-sm border border-slate-50 dark:border-black/20">
                     <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase">
                        <Ruler size={14} /> 身高
                     </div>
                     <div className="flex items-baseline gap-1 mt-auto">
                        <input 
                            type="number"
                            value={editHeight}
                            onChange={e => setEditHeight(Number(e.target.value))}
                            className="bg-transparent w-full text-4xl font-bold text-slate-800 dark:text-white outline-none p-0 tracking-tight"
                        />
                        <span className="text-sm font-bold text-slate-400">cm</span>
                     </div>
                </div>

                {/* 3. Weight */}
                <div className="col-span-1 bg-white dark:bg-[#2C2C2E] rounded-[24px] p-5 flex flex-col justify-between h-36 shadow-sm border border-slate-50 dark:border-black/20 relative group">
                     <div className="flex justify-between items-center text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase">
                        <div className="flex items-center gap-2"><Scale size={14} /> 当前体重</div>
                        <PenLine size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-300" />
                     </div>
                     <div className="flex items-baseline gap-1 mt-auto">
                        <input 
                            type="number"
                            value={editWeight}
                            onChange={e => setEditWeight(Number(e.target.value))}
                            className="bg-transparent w-full text-4xl font-bold text-slate-800 dark:text-white outline-none p-0 tracking-tight"
                            step="0.1"
                        />
                        <span className="text-sm font-bold text-slate-400">kg</span>
                     </div>
                </div>

                {/* 4. Goal */}
                <div className="col-span-1 bg-blue-50 dark:bg-blue-900/20 rounded-[24px] p-5 flex flex-col justify-between h-36 border border-blue-100 dark:border-transparent">
                     <div className="flex justify-between items-center text-blue-500 dark:text-blue-400 text-xs font-bold uppercase">
                         <div className="flex items-center gap-2"><Target size={14} /> 目标</div>
                         <ChevronDown size={12} />
                     </div>
                     <div className="relative mt-auto">
                         <select 
                            value={editGoal}
                            onChange={e => setEditGoal(e.target.value as Goal)}
                            className="w-full bg-transparent text-blue-700 dark:text-blue-300 font-bold text-xl outline-none appearance-none cursor-pointer"
                         >
                             <option value={Goal.LOSE_WEIGHT}>减脂</option>
                             <option value={Goal.MAINTAIN}>保持</option>
                             <option value={Goal.GAIN_MUSCLE}>增肌</option>
                         </select>
                         <div className="text-xs text-blue-400 dark:text-blue-500/70 font-bold mt-1">Target Strategy</div>
                     </div>
                </div>
            </div>

            {/* Save Button */}
            <button 
                onClick={handleSave}
                className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-black font-bold text-lg rounded-[24px] shadow-xl shadow-slate-200 dark:shadow-none hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 mb-4"
            >
                <Save size={20} />
                保存并更新计划
            </button>

            {/* Logout Button (Moved here) */}
            {onLogout && (
                <button 
                    onClick={onLogout}
                    className="w-full py-4 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-[24px] font-bold text-base transition-colors flex items-center justify-center gap-2"
                >
                    <LogOut size={18} />
                    退出登录
                </button>
            )}
        </div>
      </div>
    </div>
  );
};
