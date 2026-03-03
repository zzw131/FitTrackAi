import { UserProfile, Goal, WorkoutDetails, Gender, WeeklySchedule } from "../types";

// ==========================================
// 阿里云百炼 (通义千问) 配置区域
// ==========================================

// 1. 阿里云百炼的 OpenAI 兼容接口地址
const API_ENDPOINT = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";

// 2. 模型名称
// 文本模型：使用 qwen-plus
const MODEL_NAME = "qwen-plus";
// 视觉模型：用于识别图片
const VL_MODEL_NAME = "qwen-vl-plus";

// 3. 您的阿里云 API Key
const API_KEY = "sk-a892a081d77440949a293c8d89e99035";

// 系统预设指令 - 引入思维链 (CoT)
const SYSTEM_INSTRUCTION = `
你是一位拥有丰富临床经验的运动营养师。
你的任务是准确分析食物营养，过程需严谨、科学。

请务必遵循以下规则：
1. 只返回标准的 JSON 格式数据。
2. 严禁包含 Markdown 标记（如 \`\`\`json）。
3. 所有数值估算必须基于常见食物库数据。
`;

/**
 * 通用 LLM 调用函数
 */
async function callLLM(
  messages: any[], 
  temperature: number = 0.5,
  model: string = MODEL_NAME
): Promise<string> {
  if (!API_KEY) {
    console.error("❌ API Key 还没填！");
    throw new Error("API Key 未配置");
  }

  const requestMessages = [
    { role: "system", content: SYSTEM_INSTRUCTION },
    ...messages
  ];

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: model,
        messages: requestMessages,
        temperature: temperature,
        // 强制 JSON 模式 (仅 qwen-plus 支持，qwen-vl-plus 需靠 prompt 约束)
        ...(model === MODEL_NAME ? { response_format: { type: "json_object" } } : {})
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Aliyun API Error:", response.status, errorData);
      throw new Error(`API Request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "{}";
  } catch (error) {
    console.error("LLM Call Error:", error);
    throw new Error("AI 服务连接失败，请检查网络。");
  }
}

// ------------------------------------------------------------------
// 1. 纯文本分析 (增强版)
// ------------------------------------------------------------------
export const analyzeFoodText = async (text: string): Promise<{
  items: Array<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    reasoning?: string;
  }>
}> => {
  const prompt = `
    请分析这段食物描述: "${text}"。
    
    请进行以下深层思考步骤：
    1. [语义拆解]：识别用户输入的每一种食物及其数量/单位。
    2. [数据库匹配]：匹配最接近的标准食物数据。
    3. [宏量计算]：计算热量及三大营养素。
    4. [膳食纤维估算]：基于食物类型估算膳食纤维(fiber)。蔬菜/粗粮/水果给正常值，肉蛋奶给0或少量。
    
    请返回如下 JSON 格式：
    {
      "items": [
        {
          "name": "简短名称 (如: 2个水煮蛋)",
          "calories": 0,    // 整数
          "protein": 0.0,   // 保留1位小数
          "carbs": 0.0,     // 保留1位小数
          "fat": 0.0,       // 保留1位小数
          "fiber": 0.0,     // 保留1位小数 (膳食纤维)
          "reasoning": "分析依据简述"
        }
      ]
    }
  `;

  try {
    const jsonString = await callLLM([{ role: "user", content: prompt }], 0.3); 
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Text Analysis Error:", error);
    throw new Error("无法分析食物，请尝试更换描述方式。");
  }
};

// ------------------------------------------------------------------
// 2. 图片 + 文本 联合分析 (深度思考版)
// ------------------------------------------------------------------
export const analyzeFoodImage = async (base64Image: string, additionalText?: string): Promise<{
  items: Array<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    reasoning?: string;
  }>
}> => {
  
  // 构建增强型 Prompt
  let userInstruction = `
    请分析这张食物图片。
    用户的补充描述（非常重要）："${additionalText && additionalText.trim() ? additionalText : "无"}"。

    注意：如果用户的【文字描述】与【图片视觉内容】有冲突（例如图片看起来像炸鸡，但用户标注是"素肉"或"去皮"），请务必以用户的【文字描述】为准进行计算。
  `;

  const promptText = `
    ${userInstruction}
    
    请按照以下【思维链 (Chain of Thought)】步骤进行推理，不要直接猜测：
    1. [食材识别]：识别画面中所有可见的食材组件。
    2. [分量估算]：根据盘子大小或参照物，估算每种食材的重量（克）。
    3. [烹饪分析]：判断可能的烹饪方式（油炸、清蒸等），预估隐形油脂和糖分。
    4. [宏量计算]：综合以上信息，计算最终热量、蛋白质、碳水、脂肪。
    5. [膳食纤维估算]：基于食物类型估算膳食纤维(fiber)。蔬菜/粗粮/水果给正常值，肉蛋奶给0或少量。

    请务必返回合法的 JSON 格式（不要 Markdown）：
    {
      "items": [
        {
          "name": "食物名称 (如: 宫保鸡丁)",
          "calories": 0,    // 整数 (千卡)
          "protein": 0.0,   // 保留1位小数 (克)
          "carbs": 0.0,     // 保留1位小数 (克)
          "fat": 0.0,       // 保留1位小数 (克)
          "fiber": 0.0,     // 保留1位小数 (膳食纤维)
          "reasoning": "分析: 识别为... 重量约... 烹饪方式..."
        }
      ]
    }
  `;

  const messages = [
    {
      role: "user",
      content: [
        { type: "text", text: promptText },
        { type: "image_url", image_url: { url: base64Image } }
      ]
    }
  ];

  try {
    // 温度设为 0.1 以保证输出稳定性
    const jsonString = await callLLM(messages, 0.1, VL_MODEL_NAME);
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Image Analysis Error:", error);
    throw new Error("图片识别失败，请确保图片清晰。");
  }
};

// ------------------------------------------------------------------
// 3. 饮食计划生成 (保持原逻辑，微调 Prompt)
// ------------------------------------------------------------------
export const generateDietPlan = async (
  age: number,
  height: number,
  weight: number,
  gender: Gender,
  workoutDetails: WorkoutDetails,
  goal: Goal
): Promise<Partial<UserProfile>> => {
  let workoutDesc = '';

  // Type Guard for Legacy Format vs WeeklySchedule
  if ('daysPerWeek' in workoutDetails) {
      // Legacy format
      const d = workoutDetails as { daysPerWeek: number; selectedDays: string[]; durationPerSession: number; types: string[] };
      workoutDesc = `
        每周运动 ${d.daysPerWeek} 天 (具体安排: ${d.selectedDays?.join(', ') || '未指定'}),
        每次时长约 ${d.durationPerSession} 分钟,
        训练内容包含: ${d.types.join(' 和 ')}
      `;
  } else {
      // New WeeklySchedule format
      const s = workoutDetails as WeeklySchedule;
      const activeDays = Object.entries(s).filter(([_, plan]) => !plan.types.includes('休息日'));
      const daysCount = activeDays.length;
      const dayNames = activeDays.map(([day]) => day).join(', ');
      
      const allTypesSet = new Set<string>();
      activeDays.forEach(([_, plan]) => plan.types.forEach(t => allTypesSet.add(t)));
      const allTypes = Array.from(allTypesSet).join(' 和 ');
      
      const totalDuration = activeDays.reduce((sum, [_, plan]) => sum + plan.duration, 0);
      const avgDuration = daysCount > 0 ? Math.round(totalDuration / daysCount) : 0;

      workoutDesc = `
        每周运动 ${daysCount} 天 (具体安排: ${dayNames || '未指定'}),
        平均每次时长约 ${avgDuration} 分钟,
        训练内容包含: ${allTypes || '无'}
      `;
  }

  const prompt = `
    为以下用户计算每日营养目标:
    年龄: ${age}, 身高: ${height}cm, 体重: ${weight}kg, 性别: ${gender}
    
    运动情况详细描述:
    ${workoutDesc}
    (如果运动频率为0，视为久坐不动；如果包含高强度力量或无氧训练，请适当增加蛋白质和热量需求)

    目标: ${goal}
    
    请基于科学公式 (如 Mifflin-St Jeor 结合 TDEE 活动系数) 计算。
    必须返回以下 JSON 格式结构:
    {
      "targetCalories": 2000, // 整数
      "targetProtein": 150, // 整数
      "targetCarbs": 200, // 整数
      "targetFat": 60 // 整数
    }
  `;

  try {
    const jsonString = await callLLM([{ role: "user", content: prompt }], 0.7);
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Plan Generation Error:", error);
    throw new Error("无法计算计划，请稍后重试。");
  }
};

// ------------------------------------------------------------------
// 4. 智能饮食补齐 (Hybrid 模式)
// ------------------------------------------------------------------
export const getFoodRecommendation = async (
  gaps: { protein: number; carbs: number; fat: number },
  preferences: string
): Promise<{
  advice: string;
  ingredients: Array<{
    name: string;
    weight: string;
    reason: string;
  }>
}> => {
  const prompt = `
    用户当前的营养缺口是：
    - 蛋白质: ${gaps.protein}克
    - 碳水: ${gaps.carbs}克
    - 脂肪: ${gaps.fat}克

    用户希望使用以下食材来填充：'${preferences}'。

    请扮演一位精通数学的运动营养师，进行以下计算：
    1. 计算仅使用用户指定的这些食材，需要多少**生重(克)**才能尽可能填满这些缺口。
    2. **重要自动补齐**：如果用户指定的食材无法填补某类严重缺口（例如用户只写了“牛肉”，但还缺40g碳水），请**自动建议并添加**一种常见的基础食材（如米饭、红薯、燕麦、橄榄油等）来平衡，并计算其重量。
    3. 如果缺口很小（小于5g），可以忽略。

    请返回 JSON 格式：
    {
      "advice": "简短的总结建议 (例如：主要通过牛肉补充了蛋白，我为你额外增加了一些米饭来补齐碳水缺口)",
      "ingredients": [
        { "name": "食材名称 (如: 瘦牛肉)", "weight": "数值+单位 (如 220g)", "reason": "填补 48g 蛋白缺口" },
        { "name": "自动补充食材 (如: 米饭)", "weight": "数值+单位 (如 150g)", "reason": "自动添加以填补 40g 碳水缺口" }
      ]
    }
  `;

  try {
    const jsonString = await callLLM([{ role: "user", content: prompt }], 0.5);
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Recommendation Error:", error);
    throw new Error("无法生成推荐，请稍后重试。");
  }
};