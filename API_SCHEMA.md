# FitTrack API Schema

## Database Tables

### users
- `id`: INT AUTO_INCREMENT PRIMARY KEY
- `auth_code`: VARCHAR(100) NOT NULL UNIQUE
- `username`: VARCHAR(100) DEFAULT '新用户'
- `avatar`: VARCHAR(500) DEFAULT ''
- `gender`: VARCHAR(10) DEFAULT '男'
- `age`: INT DEFAULT 0
- `height`: FLOAT DEFAULT 0
- `weight`: FLOAT DEFAULT 0
- `target_goal`: VARCHAR(50) DEFAULT '减脂'
- `activity_level`: TEXT
- `target_calories`: INT DEFAULT 0
- `target_protein`: INT DEFAULT 0
- `target_carbs`: INT DEFAULT 0
- `target_fat`: INT DEFAULT 0
- `target_fiber`: INT DEFAULT 0
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### calorie_record
- `id`: INT AUTO_INCREMENT PRIMARY KEY
- `auth_code`: VARCHAR(100)
- `record_time`: VARCHAR(20) (Format: YYYY-MM-DD)
- `weight`: FLOAT
- `training_status`: VARCHAR(255)
- `training_duration`: INT
- `food_name`: TEXT
- `food_items`: TEXT (JSON)
- `calorie_intake`: FLOAT
- `protein_intake`: FLOAT DEFAULT 0
- `carbohydrate_intake`: FLOAT DEFAULT 0
- `fat_intake`: FLOAT DEFAULT 0
- `fiber_intake`: FLOAT DEFAULT 0
- `calorie_deficit`: FLOAT
- `water_intake`: FLOAT DEFAULT 0 (New field for water tracking in ml)
- `UNIQUE KEY uk_auth_date (auth_code, record_time)`

### today_food_detail
- `id`: VARCHAR(50) PRIMARY KEY
- `auth_code`: VARCHAR(100)
- `record_date`: DATE
- `food_name`: VARCHAR(100)
- `calorie`: FLOAT
- `protein`: FLOAT
- `carbohydrate`: FLOAT
- `fat`: FLOAT
- `fiber`: FLOAT DEFAULT 0
- `timestamp`: BIGINT
- `INDEX idx_auth_date (auth_code, record_date)`

## API Endpoints

### POST /api/updateWater
- Request Body:
  - `authCode`: string
  - `recordDate`: string (YYYY-MM-DD)
  - `waterIntake`: number (ml)
- Response:
  - `success`: boolean
  - `data`: object (updated record)
