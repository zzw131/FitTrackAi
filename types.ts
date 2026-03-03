
export enum Gender {
  MALE = '男',
  FEMALE = '女',
}

export enum Goal {
  LOSE_WEIGHT = '减脂',
  MAINTAIN = '保持体型',
  GAIN_MUSCLE = '增肌',
}

export interface DayPlan {
  types: string[]; // e.g. ['力量训练'] or ['休息日']
  duration: number; // minutes
}

export interface WeeklySchedule {
  [key: string]: DayPlan; // '周一': { ... }
}

// Union type to support legacy simple stats or new detailed schedule
export type WorkoutDetails = WeeklySchedule | {
  daysPerWeek: number;
  selectedDays: string[];
  durationPerSession: number;
  types: string[];
};

export interface UserProfile {
  username?: string;
  avatar?: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: Gender;
  goal: Goal;
  workoutDetails: WorkoutDetails; 
  targetCalories: number; // Standard/Average target (fallback)
  targetProtein: number; 
  targetCarbs: number; 
  targetFat: number; 
  targetFiber?: number;
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  timestamp: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  items: FoodItem[];
}
