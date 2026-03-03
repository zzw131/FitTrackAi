# FitTrack AI - 智能健身饮食追踪器

## 1. 项目概述 (Project Overview)
**FitTrack AI** 是一款由 Google Gemini 驱动的智能健身饮食计算器和追踪器。它允许用户计算理想的宏量营养素，通过文本或图像分析追踪每日摄入量，并管理每周的锻炼计划。

- **当前状态**: 原型 / 演示模式 (已启用模拟数据)
- **核心驱动**: Google Gemini 1.5/2.0 模型

## 2. 核心功能 (Core Features)
1.  **AI 食物分析**:
    -   从文本描述分析食物。
    -   从上传的图像分析食物。
    -   自动估算宏量营养素 (热量, 蛋白质, 碳水, 脂肪, 纤维)。
2.  **智能仪表盘**:
    -   **MacroRingChart**: 自定义 SVG 可视化，展示每日热量摄入 vs 目标。
    -   **VerticalPillBar**: 特定营养素的交互式进度条。
    -   **动态状态**: 根据锻炼活动 (休息, 力量, 有氧) 更新。
3.  **用户资料管理**:
    -   根据年龄、体重、身高、性别和目标计算 TDEE 和宏量营养素目标。
    -   支持每周计划配置。
4.  **日期选择与历史记录**:
    -   **日历功能**: 支持选择任意日期查看历史饮食记录。
    -   **数据隔离**: 饮食记录按日期独立存储 (`fitTrack_log_YYYY-MM-DD`)。
    -   **自动加载**: 切换日期时自动加载对应日期的饮食数据。
5.  **数据持久化**:
    -   主要: `localStorage` (用于演示/访客用户)。
    -   次要: API 同步 (在模拟模式下模拟)。

## 3. 技术栈 (Tech Stack)
- **框架**: React 19.2.3
- **构建工具**: Vite 7.3.1
- **语言**: TypeScript 5.8.2
- **样式**: Tailwind CSS (配合自定义 "玻璃态" 和 "极光" 效果)
- **AI 集成**: @google/genai SDK (Gemini 1.5/2.0 模型)
- **可视化**: Recharts, 自定义 SVG 图表
- **图标**: Lucide React

## 4. 项目结构 (Project Structure)

### 核心文件与目录
- **`/App.tsx`**: 应用程序主入口。处理全局状态 (`profile`, `foodLog`, `authMode`) 和通过 `localStorage` 进行的持久化。
- **`/components/Tracker.tsx`**: 核心仪表盘。显示宏量营养素圆环、营养条，并处理食物输入/分析。
- **`/services/apiService.ts`**: 集中式 API 处理。**当前处于 MOCK_MODE (模拟模式)**。
- **`/services/geminiService.ts`**: 用于分析食物文本和图像的 AI 逻辑。
- **`/vite.config.ts`**: 包含自定义代理和路径设置的构建配置。

### 页面功能映射
- **`components/Login.tsx`**: **登录页 (启动页)**。用于输入授权码（进入管理员模式）或选择“访客模式”。
- **`components/PlanSetup.tsx`**: **计划制定页 (信息录入)**。当用户没有缓存数据时显示。用于填写身高、体重、年龄、运动习惯，点击“计算”后会调用 AI 生成饮食计划。
- **`components/DataView.tsx`**: **在线数据总表 (后台)**。只有管理员模式下，点击主页右上角“在线总表”按钮才会进入。展示历史每一天的汇总数据，支持删除历史记录。

## 5. 配置与自定义 (Configuration)

### UI 组件与交互
-   **日历组件 (Date Picker)**:
    -   采用 Glassmorphism (玻璃拟态) + iOS 17 美学。
    -   使用全容器点击触发原生日期选择器，解决图标点击范围过小的问题。
-   **样式**:
    -   使用 CSS 动画 (`@keyframes blob`) 实现 "动态漫射光" 背景。
    -   自定义工具类 `.glass-panel` 和 `.glass-input`。

### 认证与管理员
-   **后门**: `FIXED_AUTH_CODE = 'zzw0627'` (在 `App.tsx` 中定义)。
    -   允许 "Admin" 登录以同步特定的硬编码资料。
    -   *安全提示*: 这仅用于开发/演示目的。

### 模拟模式 (Mock Mode)
-   在 `services/apiService.ts` 中设置 `const IS_MOCK_MODE = true;`。
-   **已启用**: 应用程序当前绕过所有后端调用，并使用 `setTimeout` 进行本地模拟。
-   **影响**: 没有真实数据保存到数据库。所有数据仅持久化在 `localStorage` 中或为临时数据。

## 6. 自建服务器部署说明 (Deployment Guide)

本文档将指导您如何将 FitTrack AI 前端项目连接到您自己搭建的后端服务器数据库（如 MySQL 等）。

### 步骤一：后端接口开发规范 (Server Requirements)

您的自建服务器必须实现以下 API 接口，并返回统一的 JSON 格式。

**统一响应格式：**
```json
{
  "success": true,
  "msg": "操作成功",
  "data": { ... } // 或 [ ... ]
}
```

#### 接口列表

1.  **添加今日食物明细** (`POST /api/addFood`)
    -   请求体: `{ "name": "牛肉面", "calories": 500, "protein": 20, "carbs": 60, "fat": 15, "timestamp": 1709xxxxxx, "record_date": "2024-03-01" }`
2.  **获取今日食物明细** (`GET /api/getFoods`)
    -   响应: `[{ "id": "1", "name": "...", ... }]`
3.  **清空今日明细** (`POST /api/clearFoods`)
4.  **同步每日汇总** (`POST /api/syncSummary`)
    -   功能: 将今日所有食物拼接成字符串，存入历史总表。
    -   请求体: `{ "weight": 70, "targetCalories": 2000, "trainingStatus": "...", "food_name": "...", "calorie_intake": "...", ... }`
5.  **获取历史总表** (`GET /api/getRecords`)
    -   响应: `[{ "record_time": "2024-03-01", "weight": 70, ... }]`
6.  **删除单条历史记录** (`POST /api/deleteRecord`)
    -   请求体: `{ "date": "2024-03-01" }`

### 步骤二：前端配置修改

在运行项目之前，您必须修改以下文件以指向您的服务器地址。

**1. 配置生产环境地址**
打开 `services/apiService.ts`，找到 `PRODUCTION_API_URL` 变量：

```typescript
// 修改前
export const PRODUCTION_API_URL = "https://your-own-server-address.com/api";

// 修改后示例 (注意末尾不要带斜杠)
export const PRODUCTION_API_URL = "http://123.45.67.89:3000/api"; 
```

**2. 关闭模拟模式**
在 `services/apiService.ts` 中设置 `IS_MOCK_MODE = false`。

**3. 配置本地开发代理 (可选)**
如果您在本地电脑运行前端进行开发调试，修改 `vite.config.ts`：

```typescript
proxy: {
  '/api': {
    target: 'http://localhost:8080', // 您的本地后端地址
    changeOrigin: true,
    secure: false,
  }
}
```

### 步骤三：构建与部署

1.  **构建**: 运行 `npm run build`。
2.  **输出**: 文件将生成在 `dist/` 目录中。
3.  **上传**: 将 `dist` 目录下的文件上传至您的 Nginx/Apache 服务器或静态托管服务。
    -   由于 `vite.config.ts` 中设置了 `base: './'`，`dist` 文件夹可以部署到任何子目录而不会破坏资源链接。

---
*文档更新时间: 2026-02-23*
