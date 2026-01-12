export enum Gender {
  MALE = '男',
  FEMALE = '女',
}

export enum Goal {
  LOSE_WEIGHT = '减脂',
  MAINTAIN = '保持体型',
  GAIN_MUSCLE = '增肌',
}

// Removing legacy ActivityLevel enum in favor of detailed stats
export interface WorkoutDetails {
  daysPerWeek: number;
  selectedDays: string[]; // e.g., ['周一', '周三']
  durationPerSession: number; // minutes
  types: string[]; // e.g., ['力量训练', '有氧/无氧']
}

export interface UserProfile {
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: Gender;
  goal: Goal;
  workoutDetails: WorkoutDetails; // Replaces activityLevel
  targetCalories: number;
  targetProtein: number; // g
  targetCarbs: number; // g
  targetFat: number; // g
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  timestamp: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  items: FoodItem[];
}