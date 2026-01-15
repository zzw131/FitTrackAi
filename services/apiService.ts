import { FoodItem, UserProfile } from "../types";

// ===========================================================================
// ⚠️⚠️⚠️ [自建服务器配置] 统一使用 Nginx/Vite 代理路径
// ===========================================================================
export const API_BASE_URL = "/api";

const request = async (url: string, options: RequestInit = {}) => {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options
  };

  let fetchUrl = `${API_BASE_URL}${url}`;
  if (!options.method || options.method.toUpperCase() === 'GET') {
    const separator = fetchUrl.includes('?') ? '&' : '?';
    fetchUrl = `${fetchUrl}${separator}_t=${Date.now()}`;
  }

  const response = await fetch(fetchUrl, defaultOptions);
  if (!response.ok) {
    throw new Error(`请求失败: ${response.status} ${response.statusText}`);
  }
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.msg || "接口返回数据异常");
  }
  return result.data;
};

// ========== 业务方法 ==========

/**
 * 1. 新增单条食物明细
 * 对应后端接口: POST /addFood
 */
export const addFoodDetail = async (item: FoodItem) => {
  return request('/addFood', {
    method: 'POST',
    body: JSON.stringify({
      name: item.name,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      timestamp: item.timestamp || Date.now(),
      record_date: new Date().toISOString().split('T')[0]
    })
  });
};

/**
 * 2. 读取今日食物明细
 * 对应后端接口: GET /getFoods
 */
export const getFoodDetails = async (): Promise<FoodItem[]> => {
  return request('/getFoods');
};

/**
 * 3. 清空今日食物明细
 * 对应后端接口: POST /clearFoods
 */
export const clearFoodDetails = async () => {
  return request('/clearFoods', { method: 'POST' });
};

/**
 * 4. 核心汇总同步
 * 作用：将前端拼接好的 "食物A，食物B" 等字符串写入总表
 * 对应后端接口: POST /syncSummary
 */
export const syncDailySummary = async (userProfile: UserProfile, aggregatedData?: any) => {
  const body: any = {
    weight: userProfile.weight,
    targetCalories: userProfile.targetCalories,
    trainingStatus: userProfile.workoutDetails ? `每周${userProfile.workoutDetails.daysPerWeek}练` : "未训练",
    trainingDuration: userProfile.workoutDetails?.durationPerSession || 0,
    ...aggregatedData
  };
  
  return request('/syncSummary', {
    method: 'POST',
    body: JSON.stringify(body)
  });
};

/**
 * 5. 读取历史记录
 * 对应后端接口: GET /getRecords
 */
export const getDailyRecords = async (): Promise<any[]> => {
  return request('/getRecords');
};

/**
 * 6. 删除单条食物
 * 对应后端接口: POST /deleteFood
 */
export const deleteFoodDetail = async (id: string) => {
  return request('/deleteFood', {
    method: 'POST',
    body: JSON.stringify({ id })
  });
};


/**
 * 7. 删除历史汇总记录
 * 对应后端接口: POST /deleteRecord
 */
export const deleteDailyRecord = async (id: number) => {
  return request('/deleteRecord', {
    method: 'POST',
    body: JSON.stringify({ id })
  });
};