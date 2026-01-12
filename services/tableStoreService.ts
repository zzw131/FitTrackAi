import { FoodItem, UserProfile, Gender } from "../types";

// --- 配置区域 ---
// 请在此处填入您的阿里云 TableStore 密钥
// 注意：前端直接暴露密钥存在安全风险，建议在生产环境中使用 STS Token 或后端代理
const ACCESS_KEY_ID = "YOUR_ACCESS_KEY_ID"; 
const ACCESS_KEY_SECRET = "YOUR_ACCESS_KEY_SECRET";
const INSTANCE_NAME = "reliang";
const ENDPOINT = "https://reliang.cn-hangzhou.ots.aliyuncs.com";

// 表名定义
const TABLE_DETAIL = "today_food_detail";
const TABLE_RECORD = "calorie_record";

declare global {
  interface Window {
    TableStore: any;
  }
}

// 初始化客户端
const getClient = () => {
  if (!window.TableStore) {
    throw new Error("TableStore SDK未加载");
  }
  return new window.TableStore.Client({
    accessKeyId: ACCESS_KEY_ID,
    accessKeySecret: ACCESS_KEY_SECRET,
    endpoint: ENDPOINT,
    instancename: INSTANCE_NAME,
  });
};

// 工具：生成当前时间的完整字符串 YYYY-MM-DD HH:mm:ss
const getCurrentFullTime = () => {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

// 工具：生成当日日期字符串 YYYY-MM-DD
const getCurrentDateStr = () => {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// 工具：处理 TableStore 返回的长整型 (Long)
const Long = window.TableStore ? window.TableStore.Long : { fromNumber: (n: number) => n };

/**
 * 1. 新增单条食物明细 (today_food_detail)
 */
export const addFoodDetail = async (item: FoodItem) => {
  const client = getClient();
  const detailTime = getCurrentFullTime(); // 主键：当前时间

  const params = {
    tableName: TABLE_DETAIL,
    condition: new window.TableStore.Condition(window.TableStore.RowExistenceExpectation.IGNORE, null),
    primaryKey: [{ 'detail_time': detailTime }],
    attributeColumns: [
      { 'food_name': item.name },
      { 'calorie': item.calories },
      { 'protein': item.protein },
      { 'carbohydrate': item.carbs },
      { 'fat': item.fat }
    ],
    returnContent: { returnType: window.TableStore.ReturnType.Primarykey }
  };

  return new Promise((resolve, reject) => {
    client.putRow(params, (err: any, data: any) => {
      if (err) {
        console.error('OTS Add Food Error:', err);
        reject(err);
      } else {
        resolve(data);
      }
    });
  });
};

/**
 * 2. 读取今日食物明细 (today_food_detail) - 获取全表
 */
export const getFoodDetails = async (): Promise<FoodItem[]> => {
  const client = getClient();
  // 范围查询：这里简化为获取所有数据（假设只存当天，或业务逻辑上只取当天）
  // 为了保证获取全表，使用较大的范围
  const params = {
    tableName: TABLE_DETAIL,
    direction: window.TableStore.Direction.BACKWARD, // 倒序
    inclusiveStartPrimaryKey: [{ "detail_time": window.TableStore.INF_MAX }],
    exclusiveEndPrimaryKey: [{ "detail_time": window.TableStore.INF_MIN }],
    limit: 100 // 假设一天不超过100条
  };

  return new Promise<FoodItem[]>((resolve, reject) => {
    client.getRange(params, (err: any, data: any) => {
      if (err) {
        console.error('OTS Get Details Error:', err);
        reject(err);
      } else {
        const rows = data.rows || [];
        const items: FoodItem[] = rows.map((row: any) => {
          const pk = row.primaryKey;
          const cols = row.attributes;
          
          const getVal = (name: string) => {
            const col = cols.find((c: any) => c.columnName === name);
            // 处理 TableStore 的 Long 类型
            return col ? (col.columnValue.toNumber ? col.columnValue.toNumber() : col.columnValue) : 0;
          };
          
          const getName = () => {
             const col = cols.find((c: any) => c.columnName === 'food_name');
             return col ? col.columnValue : '未知食物';
          };

          return {
            id: pk[0].value, // 使用 detail_time 作为前端 ID
            timestamp: new Date(pk[0].value).getTime(),
            name: getName(),
            calories: getVal('calorie'),
            protein: getVal('protein'),
            carbs: getVal('carbohydrate'),
            fat: getVal('fat'),
          };
        });
        
        // 过滤出今天的记录 (如果表里存了历史数据，这里做二次过滤)
        const todayStr = getCurrentDateStr();
        const todayItems = items.filter(item => {
            // detail_time 格式 "YYYY-MM-DD HH:mm:ss"
            return item.id.startsWith(todayStr);
        });

        resolve(todayItems);
      }
    });
  });
};

/**
 * 3. 清空今日食物明细 (today_food_detail)
 * 注意：TableStore 没有 truncate，需要先查后删
 */
export const clearFoodDetails = async () => {
  const client = getClient();
  
  // 1. 先查出所有主键
  const items = await getFoodDetails();
  if (items.length === 0) return;

  // 2. 批量删除 (BatchWriteRow)
  const deleteRows = items.map(item => ({
    type: 'DELETE',
    primaryKey: [{ 'detail_time': item.id }]
  }));

  const params = {
    tables: [{
      tableName: TABLE_DETAIL,
      rows: deleteRows
    }]
  };

  return new Promise((resolve, reject) => {
    client.batchWriteRow(params, (err: any, data: any) => {
      if (err) {
        console.error('OTS Clear Error:', err);
        reject(err);
      } else {
        resolve(data);
      }
    });
  });
};

/**
 * 4. 核心汇总同步 (Sync Summary)
 * 读取明细 -> 计算 -> 写入 calorie_record
 */
export const syncDailySummary = async (userProfile: UserProfile) => {
  try {
    // A. 读取今日所有明细
    const details = await getFoodDetails();
    
    // B. 自动求和
    const summary = details.reduce((acc, curr) => ({
      calories: acc.calories + curr.calories,
      protein: acc.protein + curr.protein,
      carbs: acc.carbs + curr.carbs,
      fat: acc.fat + curr.fat,
      names: acc.names ? `${acc.names}，${curr.name}` : curr.name
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, names: '' });

    // C. 计算基础代谢 (Mifflin-St Jeor)
    // 男: (10 × weight) + (6.25 × height) - (5 × age) + 5
    // 女: (10 × weight) + (6.25 × height) - (5 × age) - 161
    let bmr = 0;
    if (userProfile.gender === Gender.MALE) {
      bmr = (10 * userProfile.weight) + (6.25 * userProfile.height) - (5 * userProfile.age) + 5;
    } else {
      bmr = (10 * userProfile.weight) + (6.25 * userProfile.height) - (5 * userProfile.age) - 161;
    }

    // D. 估算训练消耗 (根据时长简单估算，或使用用户填写的)
    // 假设：每分钟训练消耗 8 大卡 (中高强度平均值)
    // 如果是休息日，训练消耗为 0
    let trainingBurn = 0;
    let trainingStatusStr = '休息日';
    let trainingDuration = 0;

    const today = new Date();
    const dayMap = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const currentDayStr = dayMap[today.getDay()];
    const { selectedDays, types, durationPerSession } = userProfile.workoutDetails || {};

    if (selectedDays && selectedDays.includes(currentDayStr)) {
        if (types && types.length > 0) {
            trainingStatusStr = types.join('+');
            trainingDuration = durationPerSession || 0;
            // 简单估算：每分钟 8 大卡
            trainingBurn = trainingDuration * 8;
        }
    }

    // E. 计算热量缺口
    // 公式：今日总消耗 - 今日总摄入
    // 今日总消耗 = 基础代谢 + 训练消耗
    const totalBurn = bmr + trainingBurn;
    const calorieDeficit = totalBurn - summary.calories;

    // F. 组装数据并写入 calorie_record
    const client = getClient();
    const recordTime = getCurrentDateStr(); // 主键：YYYY-MM-DD

    const params = {
      tableName: TABLE_RECORD,
      condition: new window.TableStore.Condition(window.TableStore.RowExistenceExpectation.IGNORE, null),
      primaryKey: [{ 'record_time': recordTime }],
      attributeColumns: [
        { 'weight': Number(userProfile.weight) }, // double
        { 'training_status': trainingStatusStr }, // string
        { 'training_duration': Number(trainingDuration) }, // int/double
        { 'food_name': summary.names || '无' }, // string
        { 'calorie_intake': summary.calories }, // double
        { 'protein_intake': summary.protein },
        { 'carbohydrate_intake': summary.carbs },
        { 'fat_intake': summary.fat },
        { 'calorie_deficit': calorieDeficit }
      ],
      returnContent: { returnType: window.TableStore.ReturnType.Primarykey }
    };

    await new Promise((resolve, reject) => {
      client.putRow(params, (err: any, data: any) => {
        if (err) reject(err);
        else resolve(data);
      });
    });

    console.log("✅ 汇总同步成功");
    return true;
  } catch (error) {
    console.error("❌ 汇总同步失败", error);
    throw error;
  }
};

/**
 * 5. 读取在线汇总总表 (calorie_record)
 */
export const getDailyRecords = async (): Promise<any[]> => {
  const client = getClient();
  const params = {
    tableName: TABLE_RECORD,
    direction: window.TableStore.Direction.BACKWARD, // 倒序，最新在最上
    inclusiveStartPrimaryKey: [{ "record_time": window.TableStore.INF_MAX }],
    exclusiveEndPrimaryKey: [{ "record_time": window.TableStore.INF_MIN }],
    limit: 50
  };

  return new Promise<any[]>((resolve, reject) => {
    client.getRange(params, (err: any, data: any) => {
      if (err) {
        console.error('OTS Get Records Error:', err);
        reject(err);
      } else {
        const rows = data.rows || [];
        const records = rows.map((row: any) => {
          const pk = row.primaryKey;
          const cols = row.attributes;
          
          const getVal = (name: string, isNum = true) => {
            const col = cols.find((c: any) => c.columnName === name);
            if (!col) return isNum ? 0 : '';
            return isNum 
              ? (col.columnValue.toNumber ? col.columnValue.toNumber() : col.columnValue) 
              : col.columnValue;
          };

          return {
            record_time: pk[0].value,
            weight: getVal('weight'),
            training_status: getVal('training_status', false),
            training_duration: getVal('training_duration'),
            food_name: getVal('food_name', false),
            calorie_intake: getVal('calorie_intake'),
            protein_intake: getVal('protein_intake'),
            carbohydrate_intake: getVal('carbohydrate_intake'),
            fat_intake: getVal('fat_intake'),
            calorie_deficit: getVal('calorie_deficit')
          };
        });
        resolve(records);
      }
    });
  });
};