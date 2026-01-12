import { UserProfile, Goal, WorkoutDetails, Gender } from "../types";

// ==========================================
// 阿里云百炼 (通义千问) 配置区域
// ==========================================

// 1. 阿里云百炼的 OpenAI 兼容接口地址
const API_ENDPOINT = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";

// 2. 模型名称
// 文本模型：使用 qwen-plus，能力强且性价比高
const MODEL_NAME = "qwen-plus";
// 视觉模型：用于识别图片 (拍照识热量)
const VL_MODEL_NAME = "qwen-vl-plus";

// 3. 您的阿里云 API Key
const API_KEY = "sk-a892a081d77440949a293c8d89e99035";

// 系统预设指令 - 针对健身应用定制
const SYSTEM_INSTRUCTION = `
你是一位专业的营养师和健身教练 AI。
你的任务是准确分析食物营养成分，以及制定科学的饮食计划。
请务必只返回标准的 JSON 格式数据，不要包含 Markdown 格式标记（如 \`\`\`json），不要包含其他解释性文字。
`;

/**
 * 通用 LLM 调用函数 (适配阿里云百炼)
 * @param messages 消息数组
 * @param temperature 随机性
 * @param model 模型名称 (可选，默认文本模型)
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

  // 构造请求体
  // 注意：对于视觉模型 (qwen-vl)，通常不建议过多依赖 system role，或者将其合并到 user prompt 中
  // 但为了保持一致性，我们尝试保留结构。如果报错，可以考虑调整。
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
        // 强制返回 JSON 对象模式 (注意：某些 VL 模型可能对 response_format 支持不同，这里做兼容处理)
        // 如果是 VL 模型，暂时移除 response_format 以防兼容性问题，靠 prompt 约束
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

// Analyze food text input to get nutritional data
export const analyzeFoodText = async (text: string): Promise<{
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}> => {
  const prompt = `
    分析这段食物描述并估算营养价值: "${text}". 
    如果未指定数量，请按标准份量估算。
    请将 'name' 字段用中文简短描述 (例如: "2个鸡蛋").
    
    必须返回以下 JSON 格式结构:
    {
      "name": "食物名称",
      "calories": 0, // 热量 (千卡)
      "protein": 0, // 蛋白质 (克)
      "carbs": 0, // 碳水 (克)
      "fat": 0 // 脂肪 (克)
    }
  `;

  try {
    const jsonString = await callLLM([{ role: "user", content: prompt }], 0.1); 
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Gemini/Qwen Food Analysis Error:", error);
    throw new Error("无法分析食物，请尝试更换描述方式。");
  }
};

// Analyze food IMAGE (Base64) to get nutritional data
export const analyzeFoodImage = async (base64Image: string, additionalText?: string): Promise<{
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}> => {
  // 针对视觉模型的 Prompt
  let userInstruction = `
    请分析这张图片。它可能是一张食物照片，或者是食品包装上的营养成分表。
    1. 如果是食物照片：请识别食物名称，并估算其热量和三大营养素（按图片中展示的份量）。
    2. 如果是营养成分表：请提取其中的热量、蛋白质、碳水化合物和脂肪数据（如果表中有“每100g”和“每份”，优先按“每份”或包装总含量估算，如果无法判断则按100g计算并在名称中标注）。
  `;

  if (additionalText && additionalText.trim().length > 0) {
    userInstruction += `\n用户特别说明: "${additionalText}"。请结合用户的说明对图片进行分析（例如用户指定了份量或具体食材）。`;
  }

  const promptText = `
    ${userInstruction}
    
    请务必返回合法的 JSON 格式，不要使用 Markdown 代码块。格式如下：
    {
      "name": "简短的中文名称 (如: '红烧牛肉面' 或 '饼干(营养表)')",
      "calories": 123, // 数字，单位千卡
      "protein": 12, // 数字，单位克
      "carbs": 20, // 数字，单位克
      "fat": 10 // 数字，单位克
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
    // 使用 VL_MODEL_NAME (qwen-vl-plus)
    const jsonString = await callLLM(messages, 0.1, VL_MODEL_NAME);
    const cleanJson = jsonString.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Qwen-VL Analysis Error:", error);
    throw new Error("图片识别失败，请确保图片清晰。");
  }
};

// Generate a personalized diet plan based on user stats
export const generateDietPlan = async (
  age: number,
  height: number,
  weight: number,
  gender: Gender,
  workoutDetails: WorkoutDetails,
  goal: Goal
): Promise<Partial<UserProfile>> => {
  const workoutDesc = `
    每周运动 ${workoutDetails.daysPerWeek} 天 (具体安排: ${workoutDetails.selectedDays?.join(', ') || '未指定'}),
    每次时长约 ${workoutDetails.durationPerSession} 分钟,
    训练内容包含: ${workoutDetails.types.join(' 和 ')}
  `;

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