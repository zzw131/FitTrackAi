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

// Analyze food text input to get nutritional data (支持多食物)
export const analyzeFoodText = async (text: string): Promise<{
  items: Array<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>
}> => {
  const prompt = `
    分析这段食物描述: "${text}". 
    用户可能一次输入了多个食物（用逗号或空格分隔），请识别出所有食物并分别估算营养。
    如果未指定数量，请按标准份量估算。
    请将 'name' 字段用中文简短描述 (例如: "2个鸡蛋").
    
    必须返回以下 JSON 格式结构 (包含 items 数组):
    {
      "items": [
        {
          "name": "食物A名称",
          "calories": 100, // 热量 (千卡)
          "protein": 10, // 蛋白质 (克)
          "carbs": 20, // 碳水 (克)
          "fat": 5 // 脂肪 (克)
        },
        ...
      ]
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

// Analyze food IMAGE (Base64) to get nutritional data (支持多食物)
export const analyzeFoodImage = async (base64Image: string, additionalText?: string): Promise<{
  items: Array<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>
}> => {
  let userInstruction = `
    请分析这张图片。它可能包含一种或多种食物，或者是一张营养成分表。
    请识别图片中的所有食物，并分别估算它们的热量和三大营养素。
  `;

  if (additionalText && additionalText.trim().length > 0) {
    userInstruction += `\n用户特别说明: "${additionalText}"。请结合说明分析。`;
  }

  const promptText = `
    ${userInstruction}
    
    请务必返回合法的 JSON 格式，不要使用 Markdown 代码块。格式如下：
    {
      "items": [
        {
          "name": "食物名称",
          "calories": 123,
          "protein": 12,
          "carbs": 20,
          "fat": 10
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