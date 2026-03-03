import { FoodItem, UserProfile } from "../types";

// ✅ 1. 生产模式
const IS_MOCK_MODE = true; 

// ✅ 2. 基础路径
export const API_BASE_URL = "/api";

export interface UserInfo {
  auth_code?: string;
  username?: string; 
  avatar?: string;   
  age: number;
  height: number;
  weight: number;
  gender: string;
  activityLevel: any; 
  targetCalories: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFat?: number;
  targetFiber?: number;
  goal?: string;
}

const getAuthCode = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('fitTrack_auth_code') || 'zzw0627';
  }
  return 'zzw0627';
};

const request = async (url: string, options: RequestInit = {}) => {
  try {
    const authCode = getAuthCode();
    const purePath = url.startsWith('/') ? url : `/${url}`;
    const separator = purePath.includes('?') ? '&' : '?';
    const fetchUrl = `${API_BASE_URL}${purePath}${separator}auth_code=${authCode}`;

    let finalOptions: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'auth_code': authCode, 
        ...options.headers
      }
    };

    if (options.method === 'POST' && options.body) {
      try {
        const bodyObj = JSON.parse(options.body as string);
        finalOptions.body = JSON.stringify({ ...bodyObj, auth_code: authCode });
      } catch (e) {
        // Body is not JSON, ignore
      }
    }

    const response = await fetch(fetchUrl, finalOptions);

    if (response.status === 401) {
      console.error("❌ 401 未授权");
      return null;
    }

    const result = await response.json();
    return result.success ? result.data : null;
  } catch (error) {
    console.error("❌ 请求失败:", error);
    return null;
  }
};

export const uploadAvatarFile = async (file: File) => {
  try {
    const authCode = getAuthCode();
    const formData = new FormData();
    formData.append('file', file);
    const fetchUrl = `${API_BASE_URL}/uploadAvatar?auth_code=${authCode}`;

    const response = await fetch(fetchUrl, {
      method: 'POST',
      body: formData,
      headers: { 'auth_code': authCode }
    });

    const result = await response.json();
    return result.success ? result.url : null;
  } catch (error) {
    console.error("上传异常:", error);
    return null;
  }
};

// --- Data Transformation Logic Removed ---

export const loginUser = async (authCode: string) => {
  return request('/login', { method: 'POST', body: JSON.stringify({ auth_code: authCode }) });
};

export const getUserProfile = async () => {
  if (IS_MOCK_MODE) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      username: "Admin",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin",
      age: 25, height: 180, weight: 75, gender: "男", goal: "增肌",
      activityLevel: { "周一": { types: ["力量训练"], duration: 60 }, "周二": { types: ["休息日"], duration: 0 }, "周三": { types: ["力量训练"], duration: 60 }, "周四": { types: ["有氧运动"], duration: 45 }, "周五": { types: ["力量训练"], duration: 60 }, "周六": { types: ["有氧运动"], duration: 60 }, "周日": { types: ["休息日"], duration: 0 } },
      targetCalories: 2600, targetProtein: 180, targetCarbs: 300, targetFat: 80, targetFiber: 35
    };
  }
  const data = await request('/login', { method: 'POST', body: JSON.stringify({}) });
  if (data) {
    return data;
  }
  return null;
};

export const updateUserProfile = async (profile: Partial<UserInfo>) => {
  if (IS_MOCK_MODE) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return { success: true };
  }
  return request('/updateUser', { method: 'POST', body: JSON.stringify(profile) });
};

export const updateUserInfo = async (userInfo: any) => {
  return updateUserProfile(userInfo);
};

export const saveUserProfile = async (profileData: any) => {
  return updateUserInfo({ ...profileData });
};

export const getFoodDetails = async (date?: string): Promise<FoodItem[]> => {
  if (IS_MOCK_MODE) {
    return [
        { id: 'mock_1', name: '全麦面包 + 煎蛋', calories: 350, protein: 18, carbs: 45, fat: 12, fiber: 6, timestamp: Date.now() - 28800000 },
        { id: 'mock_2', name: '美式咖啡 (冰)', calories: 15, protein: 0.5, carbs: 3, fat: 0, fiber: 0, timestamp: Date.now() - 25200000 },
        { id: 'mock_3', name: '香煎鸡胸肉 (200g)', calories: 330, protein: 62, carbs: 0, fat: 7, fiber: 0, timestamp: Date.now() - 14400000 },
        { id: 'mock_4', name: '西兰花 (水煮)', calories: 50, protein: 4, carbs: 10, fat: 0.5, fiber: 4, timestamp: Date.now() - 14400000 }
    ];
  }
  const query = date ? `?date=${date}` : '';
  const data = await request(`/getFoods${query}`);
  return Array.isArray(data) ? data : [];
};

export const addFoodDetail = async (item: FoodItem, selectedDate?: string) => {
  if (IS_MOCK_MODE) return { id: Date.now().toString() };
  return request('/addFood', {
    method: 'POST',
    body: JSON.stringify({
      ...item,
      record_date: selectedDate || new Date().toISOString().split('T')[0],
      date: selectedDate || new Date().toISOString().split('T')[0]
    })
  });
};

export const syncDailySummary = async (userProfile: any, summary: any, override: any) => {
  if (IS_MOCK_MODE) return { success: true };
  // Combine data for sync
  const syncData = { ...userProfile, ...summary, ...override, record_date: summary?.date || new Date().toISOString().split('T')[0] };
  return request('/syncSummary', { method: 'POST', body: JSON.stringify(syncData) });
};

export const getDailySummary = async (date?: string) => {
  if (IS_MOCK_MODE) {
    return {
      date: date || new Date().toISOString().split('T')[0],
      trainingStatus: "力量训练",
      trainingDuration: 60,
      totalCalories: 1850,
      totalProtein: 120,
      totalCarbs: 200,
      totalFat: 60,
      totalFiber: 25,
      isCheckedIn: true,
      foodLog: [
        { id: 'mock_1', name: '全麦面包 + 煎蛋', calories: 350, protein: 18, carbs: 45, fat: 12, fiber: 6, timestamp: Date.now() - 28800000 },
        { id: 'mock_3', name: '香煎鸡胸肉 (200g)', calories: 330, protein: 62, carbs: 0, fat: 7, fiber: 0, timestamp: Date.now() - 14400000 }
      ]
    };
  }
  const query = date ? `?date=${date}` : '';
  const data = await request(`/daily-summary${query}`);
  return data;
};

export const clearFoodDetails = async (date?: string) => {
  if (IS_MOCK_MODE) return [];
  return request('/clearFoodDetails', { 
    method: 'POST', 
    body: JSON.stringify({ date }) 
  });
};

export const deleteFoodDetail = async (id: string) => {
  if (IS_MOCK_MODE) return {};
  return request('/deleteFood', { method: 'POST', body: JSON.stringify({ id }) });
};

export const getDailyRecords = async (date?: string) => {
  if (IS_MOCK_MODE) {
      if (date) {
          // Return mock data with camelCase structure
          const mockRecord = {
              id: 999, date: date, weight: 70.5,
              trainingStatus: '力量训练', trainingDuration: 45,
              totalCalories: 755,
              totalProtein: 48.5,
              totalCarbs: 72,
              totalFat: 25,
              totalFiber: 8.5,
              calorieDeficit: -200,
              foodLog: [
                { id: 'mock-1', name: '1份烤冷面', calories: 420, protein: 12.5, carbs: 58, fat: 15, fiber: 2, timestamp: Date.now() },
                { id: 'mock-2', name: '美式咖啡 (大杯)', calories: 15, protein: 1, carbs: 2, fat: 0, fiber: 0, timestamp: Date.now() },
                { id: 'mock-3', name: '香煎鸡胸肉沙拉', calories: 320, protein: 35, carbs: 12, fat: 10, fiber: 6.5, timestamp: Date.now() }
              ]
          };
          return [mockRecord];
      }
      // Return multiple mock records for the DataView table
      const mockRecords = [];
      const baseDate = new Date('2026-02-26');
      const statuses = ['力量训练', '有氧训练', '休息日', '力量训练 + 有氧'];
      const foods = [
        { name: '燕麦片', calories: 300, protein: 10, carbs: 50, fat: 5, fiber: 8 },
        { name: '鸡胸肉沙拉', calories: 450, protein: 45, carbs: 20, fat: 15, fiber: 10 },
        { name: '全麦面包', calories: 200, protein: 8, carbs: 35, fat: 2, fiber: 5 },
        { name: '三文鱼', calories: 350, protein: 30, carbs: 0, fat: 20, fiber: 0 },
        { name: '牛肉面', calories: 600, protein: 35, carbs: 80, fat: 15, fiber: 4 },
        { name: '拿铁咖啡', calories: 150, protein: 8, carbs: 12, fat: 6, fiber: 0 },
        { name: '蛋白粉', calories: 120, protein: 25, carbs: 3, fat: 1, fiber: 0 },
        { name: '牛排', calories: 500, protein: 45, carbs: 0, fat: 30, fiber: 0 },
        { name: '糙米饭', calories: 220, protein: 5, carbs: 45, fat: 2, fiber: 4 }
      ];

      for (let i = 0; i < 30; i++) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        const statusIdx = i % 4;
        const status = statuses[statusIdx];
        const duration = status === '休息日' ? 0 : 45 + (i % 3) * 15;
        
        const food1 = foods[i % foods.length];
        const food2 = foods[(i + 1) % foods.length];
        const food3 = foods[(i + 2) % foods.length];
        
        const dailyFoods = i % 3 === 0 ? [food1, food2, food3] : [food1, food2];
        
        const totalCalories = dailyFoods.reduce((sum, f) => sum + f.calories, 0) + 800; // base calories
        const totalProtein = dailyFoods.reduce((sum, f) => sum + f.protein, 0) + 40;
        const totalCarbs = dailyFoods.reduce((sum, f) => sum + f.carbs, 0) + 100;
        const totalFat = dailyFoods.reduce((sum, f) => sum + f.fat, 0) + 20;
        const totalFiber = dailyFoods.reduce((sum, f) => sum + f.fiber, 0) + 10;
        
        mockRecords.push({
          id: 1000 + i,
          date: dateStr,
          weight: parseFloat((70 + (i % 5) * 0.2).toFixed(1)),
          trainingStatus: status,
          trainingDuration: duration,
          totalCalories,
          totalProtein,
          totalCarbs,
          totalFat,
          totalFiber,
          calorieDeficit: (i % 2 === 0) ? -150 : 200,
          foodLog: dailyFoods.map((f, idx) => ({
            id: `m${i}-${idx}`,
            ...f,
            timestamp: Date.now() - idx * 3600000
          }))
        });
      }
      return mockRecords;
  }
  const query = date ? `?date=${date}` : '';
  const data = await request(`/getRecords${query}`);
  if (Array.isArray(data)) {
    return data.map((r: any) => ({
      ...r,
      date: r.date || r.record_time,
      totalCalories: r.totalCalories || r.calorie_intake || 0,
      totalProtein: r.totalProtein || r.protein_intake || 0,
      totalCarbs: r.totalCarbs || r.carbohydrate_intake || 0,
      totalFat: r.totalFat || r.fat_intake || 0,
      totalFiber: r.totalFiber || r.fiber_intake || 0,
      trainingStatus: r.trainingStatus || r.training_status,
      trainingDuration: r.trainingDuration || r.training_duration
    }));
  }
  return [];
};

export const deleteDailyRecord = async (id: string | number) => {
  if (IS_MOCK_MODE) return {};
  return request('/deleteRecord', { 
    method: 'POST', 
    body: JSON.stringify({ id }) 
  });
};

export const getWeeklyProgress = async () => {
  if (IS_MOCK_MODE) return [];
  return request('/getWeeklyProgress');
};
