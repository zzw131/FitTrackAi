import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    // ✅ 核心修复 1：改为相对路径 './'
    // 解决 index.css 404 和图表崩溃问题，适配所有子目录部署
    base: './', 

    server: {
      port: 5173, // ✅ 修改建议：前端用 5173，避免和后端 3000 端口冲突
      host: '0.0.0.0',
      // 代理配置 (仅在本地运行 npm run dev 时生效，生产环境由 Nginx 处理)
      proxy: {
        '/api': {
          // ✅ 核心修复 2：指向本地后端，去掉那个假网址
          target: 'http://127.0.0.1:3000', 
          changeOrigin: true,
          secure: false,
        }
      }
    },
    plugins: [react()],
    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});