const express = require('express');
const cors = require('cors');
const axios = require('axios');
const app = express();
const port = 3000;

// ===================== 替换为你的WPS表单提交链接 =====================
const WPS_FORM_URL = "https://www.kdocs.cn/wo/sl/v1HSZAj";
// ================================================================

// 跨域配置
app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json());

// 核心接口：提交数据到WPS表单（自动追加到表格）
app.post('/sync-fitness', async (req, res) => {
  // 你的前端传的是数组 { data: [ { ... } ] }，取第一个对象
  const formData = req.body.data && req.body.data[0]; 
  
  if (!formData) {
    console.log('❌ 收到无效数据');
    return res.json({ success: false, msg: '无效的数据格式' });
  }

  console.log('✅ 收到数据，准备提交到WPS表单：', formData);

  try {
    // 模拟表单提交（WPS表单的提交格式）
    const response = await axios.post(WPS_FORM_URL, {
      data: Object.entries(formData).map(([key, value]) => ({
        name: key,
        value: String(value)
      }))
    }, {
      headers: { 'Content-Type': 'application/json' }
    });

    console.log('✅ 数据成功追加到WPS表格！');
    res.json({
      success: true,
      msg: '数据同步成功，已追加到WPS表格！'
    });

  } catch (err) {
    console.error('❌ 表单提交失败：', err.message);
    res.json({
      success: false,
      msg: `同步失败：${err.message}`
    });
  }
});

app.listen(port, () => {
  console.log(`✅ WPS表单同步服务启动成功！端口：${port}`);
});
