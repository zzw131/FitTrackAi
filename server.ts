import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import { createServer as createViteServer } from 'vite';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Database connection configuration
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fittrack',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  // Create a connection pool
  const pool = mysql.createPool(dbConfig);

  // Middleware to check auth_code (simple check)
  const checkAuth = (req: any, res: any, next: any) => {
    const authCode = req.headers['auth_code'] || req.query.auth_code || req.body.auth_code;
    if (!authCode) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Missing auth_code' });
    }
    next();
  };

  // --- API Routes ---

  // 1. Get Foods
  app.get('/api/getFoods', checkAuth, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM foods');
      
      // Map to FoodItem model
      const foodItems = (rows as any[]).map(row => ({
        id: row.id,
        name: row.food_name,
        calories: row.calorie, // Map calorie -> calories
        protein: row.protein,
        carbs: row.carbohydrate, // Map carbohydrate -> carbs
        fat: row.fat,
        fiber: row.fiber,
        timestamp: row.timestamp || Date.now() // Fallback if timestamp missing
      }));

      res.json({ success: true, data: foodItems });
    } catch (error) {
      console.error('Error fetching foods:', error);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  });

  // 2. Get Daily Summary
  app.get('/api/daily-summary', checkAuth, async (req, res) => {
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'Date required' });

    try {
      const [rows] = await pool.query('SELECT * FROM calorie_record WHERE record_time = ?', [date]);
      
      if ((rows as any[]).length === 0) {
        return res.json({ success: true, data: null });
      }

      const row = (rows as any[])[0];
      
      // Parse food_items JSON
      let foodLog = [];
      try {
        foodLog = row.food_items ? JSON.parse(row.food_items) : [];
        // Ensure foodLog items follow FoodItem model if stored in legacy format
        foodLog = foodLog.map((item: any) => ({
          ...item,
          calories: item.calories || item.calorie,
          carbs: item.carbs || item.carbohydrate,
          name: item.name || item.food_name
        }));
      } catch (e) {
        console.error('Error parsing food_items:', e);
        foodLog = [];
      }

      // Map to DailySummary model
      const dailySummary = {
        date: row.record_time,
        weight: row.weight,
        trainingStatus: row.training_status,
        trainingDuration: row.training_duration,
        totalCalories: row.calorie_intake, // Map calorie_intake -> totalCalories
        totalProtein: row.protein_intake, // Map protein_intake -> totalProtein
        totalCarbs: row.carbohydrate_intake, // Map carbohydrate_intake -> totalCarbs
        totalFat: row.fat_intake, // Map fat_intake -> totalFat
        totalFiber: row.fiber_intake, // Map fiber_intake -> totalFiber
        foodLog: foodLog
      };

      res.json({ success: true, data: dailySummary });
    } catch (error) {
      console.error('Error fetching daily summary:', error);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  });

  // 3. Get Records (History)
  app.get('/api/getRecords', checkAuth, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM calorie_record ORDER BY record_time DESC LIMIT 30');
      
      const records = (rows as any[]).map(row => {
        let foodLog = [];
        try {
          foodLog = row.food_items ? JSON.parse(row.food_items) : [];
          foodLog = foodLog.map((item: any) => ({
              ...item,
              calories: item.calories || item.calorie,
              carbs: item.carbs || item.carbohydrate,
              name: item.name || item.food_name
          }));
        } catch (e) {
          foodLog = [];
        }

        return {
          date: row.record_time,
          weight: row.weight,
          trainingStatus: row.training_status,
          trainingDuration: row.training_duration,
          totalCalories: row.calorie_intake,
          totalProtein: row.protein_intake,
          totalCarbs: row.carbohydrate_intake,
          totalFat: row.fat_intake,
          totalFiber: row.fiber_intake,
          foodLog: foodLog
        };
      });

      res.json({ success: true, data: records });
    } catch (error) {
      console.error('Error fetching records:', error);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  });

  // 4. Sync Summary (Save/Update)
  app.post('/api/syncSummary', checkAuth, async (req, res) => {
    const body = req.body;
    const date = body.date || body.record_date;
    const weight = body.weight;
    const trainingStatus = body.trainingStatus || body.training_status;
    const trainingDuration = body.trainingDuration || body.training_duration;
    const totalCalories = body.totalCalories !== undefined ? body.totalCalories : body.calorie_intake;
    const totalProtein = body.totalProtein !== undefined ? body.totalProtein : body.protein_intake;
    const totalCarbs = body.totalCarbs !== undefined ? body.totalCarbs : body.carbohydrate_intake;
    const totalFat = body.totalFat !== undefined ? body.totalFat : body.fat_intake;
    const totalFiber = body.totalFiber !== undefined ? body.totalFiber : body.fiber_intake;
    
    let foodLog = body.foodLog;
    if (!foodLog && body.food_items) {
      try {
        foodLog = typeof body.food_items === 'string' ? JSON.parse(body.food_items) : body.food_items;
      } catch (e) {
        foodLog = [];
      }
    }
    foodLog = foodLog || [];

    if (!date) return res.status(400).json({ success: false, message: 'Date required' });

    try {
      // Prepare food_items JSON string
      // Ensure we store standard FoodItem model, but if input is legacy, map it?
      // The prompt says: "Ensure foodItems.push strictly uses calories: f.calorie, carbs: f.carbohydrate"
      // This implies the input `f` (from `foodLog`?) might have `calorie`/`carbohydrate` if it came from a legacy source?
      // But we are receiving `foodLog` from frontend which SHOULD be standard now.
      // However, to be safe and follow instructions:
      const foodItemsToStore = foodLog.map((f: any) => ({
        id: f.id,
        name: f.name || f.food_name,
        calories: f.calories !== undefined ? f.calories : f.calorie, // Prioritize standard, fallback to legacy
        protein: f.protein,
        carbs: f.carbs !== undefined ? f.carbs : f.carbohydrate, // Prioritize standard, fallback to legacy
        fat: f.fat,
        fiber: f.fiber,
        timestamp: f.timestamp
      }));

      const foodItemsJson = JSON.stringify(foodItemsToStore);

      // Check if record exists
      const [existing] = await pool.query('SELECT * FROM calorie_record WHERE record_time = ?', [date]);

      if ((existing as any[]).length > 0) {
        // Update
        await pool.query(
          `UPDATE calorie_record SET 
            weight = ?, training_status = ?, training_duration = ?, 
            calorie_intake = ?, protein_intake = ?, carbohydrate_intake = ?, fat_intake = ?, fiber_intake = ?, 
            food_items = ? 
           WHERE record_time = ?`,
          [weight, trainingStatus, trainingDuration, totalCalories, totalProtein, totalCarbs, totalFat, totalFiber, foodItemsJson, date]
        );
      } else {
        // Insert
        await pool.query(
          `INSERT INTO calorie_record 
            (record_time, weight, training_status, training_duration, 
             calorie_intake, protein_intake, carbohydrate_intake, fat_intake, fiber_intake, food_items) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [date, weight, trainingStatus, trainingDuration, totalCalories, totalProtein, totalCarbs, totalFat, totalFiber, foodItemsJson]
        );
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Error syncing summary:', error);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  });

  // Login (Mock/Simple)
  app.post('/api/login', async (req, res) => {
      // In a real app, verify auth_code against DB
      res.json({ success: true, data: { token: 'mock-token' } });
  });

  // Update User Profile
  app.post('/api/updateUser', checkAuth, async (req, res) => {
      // Implement user profile update
      res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    app.use(express.static(path.join(__dirname, 'dist')));
  }

  // Start server
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
