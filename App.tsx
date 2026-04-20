import React, { useState, useEffect } from 'react';
import { UserProfile, FoodItem, Gender, Goal, WeeklySchedule } from './types';
import Tracker from './components/Tracker';
import Login from './components/Login';
import { Header } from './components/Header';
import { getDailyRecords, getUserProfile, updateUserProfile, getDailySummary, getFoodDetails, deleteFoodDetail } from './services/apiService';

type AuthMode = 'admin' | 'guest' | null;

const FIXED_AUTH_CODE = 'zzw0627';

// Default initial profile for new users or reset state
const DEFAULT_PROFILE: UserProfile = {
    username: 'User',
    age: 25,
    height: 175,
    weight: 70,
    gender: Gender.MALE,
    goal: Goal.MAINTAIN,
    workoutDetails: {
      '周一': { types: ['休息日'], duration: 0 },
      '周二': { types: ['休息日'], duration: 0 },
      '周三': { types: ['休息日'], duration: 0 },
      '周四': { types: ['休息日'], duration: 0 },
      '周五': { types: ['休息日'], duration: 0 },
      '周六': { types: ['休息日'], duration: 0 },
      '周日': { types: ['休息日'], duration: 0 },
    },
    targetCalories: 2000,
    targetProtein: 100,
    targetCarbs: 250,
    targetFat: 60,
    targetFiber: 30
};

// 🌟 核心引擎：动态营养计算工具函数 V3.0
const calculateNutritionTargets = (weight: number, height: number, age: number, gender: string, goal: string) => {
  // 步骤 1：基础代谢 BMR (Mifflin-St Jeor)
  // 兼容判断女性 (无论是 Enum 还是中文)
  const isFemale = gender === '女' || gender === Gender.FEMALE;
  const BMR = (10 * weight) + (6.25 * height) - (5 * age) + (isFemale ? -161 : 5);

  // 步骤 2：总能量消耗 TDEE (锁定 1.35 敏捷系数)
  const TDEE = BMR * 1.35;

  // 步骤 3 & 4：目标分支动态路由
  let offset = 0;
  let proteinMultiplier = 2.0;

  const goalStr = String(goal);
  if (goalStr.includes('减脂') || goal === Goal.LOSE_WEIGHT) {
    offset = -250;
    proteinMultiplier = 2.2;
  } else if (goalStr.includes('增肌') || goal === Goal.GAIN_MUSCLE) {
    offset = 300;
    proteinMultiplier = 1.8;
  } else {
    // 保持
    offset = 0;
    proteinMultiplier = 2.0;
  }

  // 最终绝对值计算
  const targetCalories = Math.round(TDEE + offset);
  const targetProtein = Math.round(weight * proteinMultiplier);
  const targetFat = Math.round(weight * 1.0);
  const targetCarbs = Math.round((targetCalories - (targetProtein * 4) - (targetFat * 9)) / 4);

  return {
    targetCalories,
    targetProtein,
    targetFat,
    targetCarbs,
    targetFiber: 30 // 膳食纤维设定一个合理的安全常量
  };
};

const App: React.FC = () => {
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('fitTrack_auth') as AuthMode;
    return null;
  });

  // State: Profile (Single Source of Truth)
  const [profile, setProfile] = useState<UserProfile>(() => {
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('fitTrack_profile');
      return savedProfile ? JSON.parse(savedProfile) : DEFAULT_PROFILE;
    }
    return DEFAULT_PROFILE;
  });

  // State: Date
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  // State: Total Record Days
  const [totalRecordDays, setTotalRecordDays] = useState(0);

  // State: FoodLog
  const [foodLog, setFoodLog] = useState<FoodItem[]>(() => {
    if (typeof window !== 'undefined') {
      const today = new Date().toISOString().split('T')[0];
      const key = `fitTrack_log_${today}`;
      const saved = localStorage.getItem(key);
      if (saved) return JSON.parse(saved);
      
      // Mock data for today if empty
      return [
        {
          id: 'mock-001',
          name: '1份烤冷面',
          calories: 420,
          protein: 12.5,
          carbs: 58.0,
          fat: 15.0,
          fiber: 2.0,
          timestamp: Date.now() - 1000 * 60 * 60 * 2
        },
        {
          id: 'mock-002',
          name: '美式咖啡 (大杯)',
          calories: 15,
          protein: 1.0,
          carbs: 2.0,
          fat: 0.0,
          fiber: 0.0,
          timestamp: Date.now() - 1000 * 60 * 60 * 4
        },
        {
          id: 'mock-003',
          name: '香煎鸡胸肉沙拉',
          calories: 320,
          protein: 35.0,
          carbs: 12.0,
          fat: 10.0,
          fiber: 6.5,
          timestamp: Date.now() - 1000 * 60 * 60 * 6
        }
      ];
    }
    return [];
  });

  // Load data when date changes
  useEffect(() => {
      const key = `fitTrack_log_${selectedDate}`;
      const saved = localStorage.getItem(key);
      
      // Always clear first to avoid showing stale data while fetching
      setFoodLog([]); 

      // If admin, ALWAYS fetch from API to ensure data context switch
      if (authMode === 'admin') {
          // If we have local data, show it briefly while fetching (optional, but better to just fetch)
          if (saved) {
             try { setFoodLog(JSON.parse(saved)); } catch(e) {}
          }

          const loadData = async () => {
            try {
              const summary = await getDailySummary(selectedDate);
              const details = await getFoodDetails(selectedDate); 
              
              // Fetch total record days
              const records = await getDailyRecords();
              setTotalRecordDays(records.length);
              
              if (details && details.length > 0) {
                setFoodLog(details);
              } else if (summary && summary.foodLog) {
                setFoodLog(summary.foodLog);
              } else {
                setFoodLog([]);
              }
            } catch (err) {
              console.error("加载数据失败:", err);
            }
          };
          loadData();
      } else {
          // Guest mode: rely on local storage
          if (saved) {
              setFoodLog(JSON.parse(saved));
          }
      }
  }, [selectedDate, authMode]);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  // Theme Effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Auth Effect
  useEffect(() => {
    if (authMode) localStorage.setItem('fitTrack_auth', authMode);
    else localStorage.removeItem('fitTrack_auth');
  }, [authMode]);

  // Persistence Effects (Local)
  useEffect(() => {
    localStorage.setItem('fitTrack_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    const key = `fitTrack_log_${selectedDate}`;
    localStorage.setItem(key, JSON.stringify(foodLog));
  }, [foodLog, selectedDate]);

  // Admin Data Sync on Login
  useEffect(() => {
    if (authMode !== 'admin') return;
    const initData = async () => {
      localStorage.setItem('fitTrack_auth_code', FIXED_AUTH_CODE);
      try {
        const data: any = await getUserProfile();
        if (data && data.weight && Number(data.weight) > 0) {
             const mappedProfile: UserProfile = {
                username: data.username || '',
                avatar: data.avatar || '', 
                age: data.age, 
                height: data.height, 
                weight: data.weight, 
                gender: data.gender, 
                goal: data.goal,
                workoutDetails: typeof data.activityLevel === 'string' ? JSON.parse(data.activityLevel) : data.activityLevel,
                targetCalories: data.targetCalories,
                targetProtein: data.targetProtein || 0, 
                targetCarbs: data.targetCarbs || 0, 
                targetFat: data.targetFat || 0, 
                targetFiber: data.targetFiber || 0
             };
             setProfile(mappedProfile);
        }
      } catch (e) { console.error("Failed to sync profile:", e); }
    };
    initData();
  }, [authMode]);

  const handleLogin = (mode: AuthMode) => setAuthMode(mode);

  // 🚨 核心拦截与分发点
  const handleUpdateProfile = async (newProfile: UserProfile) => {
      // 1. 调用上方定义的 V3.0 动态营养计算引擎
      const calculatedTargets = calculateNutritionTargets(
          newProfile.weight,
          newProfile.height,
          newProfile.age,
          newProfile.gender,
          newProfile.goal
      );

      // 2. 将弹窗里传来的基础数据，和算出来的目标数据合并成完整的新档案
      const fullProfileWithTargets = {
          ...newProfile,
          ...calculatedTargets
      };

      // 3. 瞬间更新本地 UI（这一步会立即触发页面上圆环的数据变化）
      setProfile(fullProfileWithTargets);
      
      // 4. 发送合并后的最新数据给宝塔服务器！
      if (authMode === 'admin') {
          try {
              const apiPayload = {
                  username: fullProfileWithTargets.username,
                  avatar: fullProfileWithTargets.avatar,
                  age: fullProfileWithTargets.age,
                  height: fullProfileWithTargets.height,
                  weight: fullProfileWithTargets.weight,
                  gender: fullProfileWithTargets.gender,
                  goal: fullProfileWithTargets.goal,
                  activityLevel: fullProfileWithTargets.workoutDetails,
                  targetCalories: fullProfileWithTargets.targetCalories,
                  targetProtein: fullProfileWithTargets.targetProtein,
                  targetCarbs: fullProfileWithTargets.targetCarbs,
                  targetFat: fullProfileWithTargets.targetFat,
                  targetFiber: fullProfileWithTargets.targetFiber
              };
              
              await updateUserProfile(apiPayload);
              console.log("✅ 个人资料及新营养计划已同步到服务器");
          } catch (error) {
              console.error("❌ 同步到服务器失败:", error);
          }
      }
  };

  const handleAddFood = (item: FoodItem) => setFoodLog(prev => [...prev, item]);
  const handleRemoveFood = async (id: string) => {
      setFoodLog(prev => prev.filter(item => item.id !== id));
      if (authMode === 'admin') {
          try {
              await deleteFoodDetail(id);
              console.log("✅ 食物记录已从服务器删除");
          } catch (error) {
              console.error("❌ 删除食物记录失败:", error);
              throw error; 
          }
      }
  };
  const handleClearLog = () => setFoodLog([]);
  
  const handleLogout = () => { 
      setAuthMode(null); 
      setProfile(DEFAULT_PROFILE); 
      setFoodLog([]); 
      localStorage.clear(); 
  }

  if (!authMode) return <Login onLogin={handleLogin} />;

  return (
    <div className="relative min-h-screen w-full font-sans selection:bg-indigo-500/30 selection:text-indigo-900 bg-slate-50 dark:bg-black transition-colors duration-500 overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-purple-300/40 dark:bg-indigo-900/30 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-blue-300/40 dark:bg-blue-900/30 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      </div>
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header isDarkMode={isDarkMode} onToggleTheme={() => setIsDarkMode(!isDarkMode)} onNavigateHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
        <main className="flex-grow pt-24 px-0">
            <Tracker 
                isGuest={authMode === 'guest'} 
                userProfile={profile} 
                foodLog={foodLog} 
                onUpdateProfile={handleUpdateProfile}
                onAddFood={handleAddFood} 
                onRemoveFood={handleRemoveFood} 
                onClearLog={handleClearLog} 
                onLogout={handleLogout} 
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
                totalRecordDays={totalRecordDays}
            />
        </main>
        <footer className="w-full md:w-[92%] lg:w-[92%] xl:w-[61.1%] mx-auto px-6 py-10 pb-32 md:pb-16 mt-16 border-t border-white/20 dark:border-white/5 text-slate-500 dark:text-zinc-500 bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-t-3xl">
          <div className="flex flex-col md:flex-row justify-center items-center gap-4 text-center"><p className="text-sm">© 2026 FitTrack AI | All rights reserved</p></div>
        </footer>
      </div>
    </div>
  );
};

export default App;