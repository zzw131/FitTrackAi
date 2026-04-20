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

// 🎯 核心修复点在这里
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
    
    // 💡 修复逻辑：
    // 如果 success 为 true，优先返回 result.data。
    // 如果没有 data 字段（比如打卡同步接口），则返回整个 result 对象，确保前端不拿 null。
    if (result.success) {
      return result.data !== undefined ? result.data : result;
    }
    
    return null;
  } catch (error) {
    console.error("❌ 请求失败:", error);
    return null;
  }
};

// --- 以下函数保持原样，无需变动 ---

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
  return data; // 直接返回 data (可能是 profile 对象或 null)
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
        { id: 'mock_1', name: '全麦面包 + 煎蛋', calories: 350, protein: 18, carbs: 45, fat: 12, fiber: 6, timestamp: Date.now() - 28800000 }
    ];
  }
  const query = date ? `?recordDate=${date}` : '';
  const data = await request(`/getFoods${query}`);
  return Array.isArray(data) ? data : [];
};

export const addFoodDetail = async (item: FoodItem, selectedDate?: string) => {
  if (IS_MOCK_MODE) return { id: Date.now().toString() };
  const finalDate = selectedDate || new Date().toISOString().split('T')[0];
  return request('/addFood', {
    method: 'POST',
    body: JSON.stringify({
      ...item,
      recordDate: finalDate 
    })
  });
};

export const syncDailySummary = async (userProfile: any, summary: any, override: any) => {
  if (IS_MOCK_MODE) return { success: true };
  const finalDate = override?.date || summary?.date || new Date().toISOString().split('T')[0];
  const syncData = { 
      ...userProfile, 
      ...summary, 
      ...override, 
      recordDate: finalDate 
  };
  return request('/syncSummary', { method: 'POST', body: JSON.stringify(syncData) });
};

export const syncTrainingStatus = async (date: string, status: string, duration: number) => {
  if (IS_MOCK_MODE) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return { success: true };
  }
  return request('/updateTraining', {
    method: 'POST',
    body: JSON.stringify({
      recordDate: date,
      trainingStatus: status,
      trainingDuration: duration
    })
  });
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
      foodLog: []
    };
  }
  const query = date ? `?recordDate=${date}` : '';
  const data = await request(`/daily-summary${query}`);
  return data;
};

export const clearFoodDetails = async (date?: string) => {
  if (IS_MOCK_MODE) return [];
  return request('/clearFoodDetails', { 
    method: 'POST', 
    body: JSON.stringify({ recordDate: date }) 
  });
};

export const deleteFoodDetail = async (id: string) => {
  if (IS_MOCK_MODE) return {};
  return request('/deleteFood', { method: 'POST', body: JSON.stringify({ id }) });
};

export const getDailyRecords = async (date?: string) => {
  if (IS_MOCK_MODE) return [];
  const query = date ? `?recordDate=${date}` : '';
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