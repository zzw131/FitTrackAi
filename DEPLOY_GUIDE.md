# 🛠️ 自建服务器部署说明文档

本文档将指导您如何将 FitTrack AI 前端项目连接到您自己搭建的后端服务器数据库（如 MySQL 等）。

---

## 1. 前端配置修改 (必读)

在运行项目之前，您必须修改以下文件以指向您的服务器地址。

### 📍 步骤一：配置生产环境地址
打开文件：`services/apiService.ts`

找到代码顶部的 `PRODUCTION_API_URL` 变量，将其修改为您的服务器公网地址：

```typescript
// 修改前
export const PRODUCTION_API_URL = "https://your-own-server-address.com/api";

// 修改后示例 (注意末尾不要带斜杠，除非您的接口路径特殊)
export const PRODUCTION_API_URL = "http://123.45.67.89:3000/api"; 
// 或者域名
export const PRODUCTION_API_URL = "https://api.myfitness.com/api";
```

### 📍 步骤二：配置本地开发代理 (可选)
如果您在本地电脑 (`localhost`) 运行前端进行开发调试，需要修改 `vite.config.ts` 中的代理配置。

打开文件：`vite.config.ts`

```typescript
proxy: {
  '/api': {
    // 将此处改为您本地后端运行的地址
    target: 'http://localhost:8080', 
    changeOrigin: true,
    secure: false,
  }
}
```

---

## 2. 后端接口开发规范 (Server Requirements)

您的自建服务器必须实现以下 6 个 API 接口，并返回统一的 JSON 格式。

**统一响应格式：**
```json
{
  "success": true,
  "msg": "操作成功",
  "data": { ... } // 或 [ ... ]
}
```

### 📋 接口列表

#### 1. 添加今日食物明细
*   **路径**: `POST /api/addFood`
*   **功能**: 保存单条食物记录。
*   **请求体 (Body)**:
    ```json
    {
      "name": "牛肉面",
      "calories": 500,
      "protein": 20,
      "carbs": 60,
      "fat": 15,
      "timestamp": 1709xxxxxx,
      "record_date": "2024-03-01"
    }
    ```

#### 2. 获取今日食物明细
*   **路径**: `GET /api/getFoods`
*   **功能**: 获取当天已记录的所有食物列表（用于前端展示“今日记录”）。
*   **响应数据**:
    ```json
    [
      { "id": "1", "name": "...", "calories": 500, "protein": 20, "carbs": 60, "fat": 15 }
    ]
    ```

#### 3. 清空今日明细
*   **路径**: `POST /api/clearFoods`
*   **功能**: 删除当天所有明细记录。

#### 4. 同步每日汇总 (核心)
*   **路径**: `POST /api/syncSummary`
*   **功能**: 将今日所有食物拼接成字符串，存入历史总表。
*   **请求体**:
    ```json
    {
      "weight": 70,
      "targetCalories": 2000,
      "trainingStatus": "每周3练",
      "trainingDuration": 60,
      "food_name": "牛肉面，鸡蛋，牛奶",      // 前端已拼接好的字符串
      "calorie_intake": "500，150，120",   // 前端已拼接好的字符串
      "protein_intake": "...",
      "carbohydrate_intake": "...",
      "fat_intake": "..."
    }
    ```
*   **后端逻辑建议**: 根据当前日期 (`YYYY-MM-DD`) 作为主键。如果当日已存在记录，则**更新**；如果不存在，则**插入**。

#### 5. 获取历史总表
*   **路径**: `GET /api/getRecords`
*   **功能**: 获取所有历史日期的汇总数据（用于“在线总表”页面）。
*   **响应数据**:
    ```json
    [
      {
        "record_time": "2024-03-01",
        "weight": 70,
        "training_status": "...",
        "training_duration": 60,
        "food_name": "...",
        "calorie_intake": "...",
        "protein_intake": "...",
        "carbohydrate_intake": "...",
        "fat_intake": "...",
        "calorie_deficit": "-200" // 可选，后端计算或由前端展示逻辑处理
      }
    ]
    ```

#### 6. 删除单条历史记录 (新增)
*   **路径**: `POST /api/deleteRecord`
*   **功能**: 删除指定日期的历史汇总记录。
*   **请求体**:
    ```json
    {
      "date": "2024-03-01" // 需要删除记录的主键日期
    }
    ```

---

## 3. 部署流程

1.  **后端部署**: 确保您的后端服务已启动，并能通过 Postman 等工具访问上述接口。
2.  **前端修改**: 按照本文档第一部分修改 `PRODUCTION_API_URL`。
3.  **前端构建**: 运行 `npm run build` 生成 `dist` 目录。
4.  **上传**: 将 `dist` 目录下的文件上传至您的 Nginx/Apache 服务器或静态托管服务。

---

## 4. 📂 前端文件结构说明 (Frontend Structure)

为了帮助您更好地理解和维护代码，以下是主要文件对应的页面功能映射：

### 核心组件 (Components)
*   **`components/Login.tsx`**
    *   **页面**: **登录页 (启动页)**
    *   **功能**: 也就是您打开应用看到的第一个页面。用于输入授权码（进入管理员模式）或选择“访客模式”。
*   **`components/PlanSetup.tsx`**
    *   **页面**: **计划制定页 (信息录入)**
    *   **功能**: 当用户没有缓存数据时显示。用于填写身高、体重、年龄、运动习惯，点击“计算”后会调用 AI 生成饮食计划。
*   **`components/Tracker.tsx`**
    *   **页面**: **今日概览 (主页)**
    *   **功能**: 核心功能页。显示今日摄入热量圆环、添加食物、拍照识别、导出 CSV、手动同步按钮等。
*   **`components/DataView.tsx`**
    *   **页面**: **在线数据总表 (后台)**
    *   **功能**: 只有管理员模式下，点击主页右上角“在线总表”按钮才会进入。展示历史每一天的汇总数据，支持删除历史记录。

### 服务与逻辑 (Services & Logic)
*   **`App.tsx`**
    *   **作用**: **主控制器**。负责判断用户状态（已登录？有计划？），并在上述页面之间进行切换。
*   **`services/apiService.ts`**
    *   **作用**: **后端通信层**。所有与您的自建服务器交互的 `fetch` 请求（增删改查）都写在这里。
*   **`services/geminiService.ts`**
    *   **作用**: **AI 智能层**。负责调用阿里云百炼（通义千问）接口，进行食物图片/文字分析和个性化计划生成。

祝您部署顺利！