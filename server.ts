import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes (Placeholders)
  const apiRouter = express.Router();

  apiRouter.post('/login', (req, res) => {
    res.json({ success: true, data: { username: 'Admin', role: 'admin' } });
  });

  apiRouter.post('/updateUser', (req, res) => {
    res.json({ success: true });
  });

  apiRouter.get('/getFoods', (req, res) => {
    res.json({ success: true, data: [] });
  });

  apiRouter.post('/addFood', (req, res) => {
    res.json({ success: true, data: { id: Date.now().toString() } });
  });

  apiRouter.post('/syncSummary', (req, res) => {
    res.json({ success: true });
  });

  apiRouter.post('/updateTraining', (req, res) => {
    res.json({ success: true });
  });

  apiRouter.get('/daily-summary', (req, res) => {
    res.json({ success: true, data: {} });
  });

  apiRouter.post('/clearFoodDetails', (req, res) => {
    res.json({ success: true, data: [] });
  });

  apiRouter.post('/deleteFood', (req, res) => {
    res.json({ success: true });
  });

  apiRouter.get('/getRecords', (req, res) => {
    res.json({ success: true, data: [] });
  });

  apiRouter.post('/deleteRecord', (req, res) => {
    res.json({ success: true });
  });

  apiRouter.get('/getWeeklyProgress', (req, res) => {
    res.json({ success: true, data: [] });
  });

  apiRouter.post('/uploadAvatar', (req, res) => {
    res.json({ success: true, url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin' });
  });

  app.use('/api', apiRouter);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error starting server:', err);
});
