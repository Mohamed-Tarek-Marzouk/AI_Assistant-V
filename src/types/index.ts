
export type Priority = "High" | "Medium" | "Low";

export type ResourceType = "video" | "document" | "app" | "note" | "other";

export interface Resource {
  id: string;
  title: string;
  url: string;
  type: ResourceType;
  createdAt: string; // ISO string date
  updatedAt: string; // ISO string date
}

export type TaskStatus = "todo" | "inprogress" | "done";

export interface Task {
  id: string;
  userId: string; 
  title: string;
  description?: string;
  notes?: string; 
  priority: Priority;
  status: TaskStatus; 
  dueDate?: string; 
  dueDateEpoch?: number | null; 
  startTime?: string; // ISO string for start time
  endTime?: string;   // ISO string for end time
  reminderOffset?: number | null; // Minutes before due date to send reminder
  completed: boolean;
  completedAt?: string | null; 
  createdAt: string; 
  updatedAt: string;
  createdAtEpoch: number; 
  goalId?: string; 
  isHabit?: boolean; 
  habitDate?: string; 
  originalSuggestedTaskId?: string; 
  moduleTitle?: string; 
  resources?: Resource[];
  sharedWith?: string[];
  ownerName?: string;
}

export type Locale = "en" | "ar";

export interface Translations {
  [key: string]: string;
}

export interface SuggestedTask {
  id: string; 
  title: string;
  completed: boolean;
  recurrence?: "daily" | "weekly" | "once"; 
}

export interface GoalModule {
  id: string; 
  title: string;
  description: string;
  suggestedTasks: SuggestedTask[]; 
  status: "pending" | "in-progress" | "completed";
}

export interface Goal {
  id:string; 
  userId: string; 
  description: string;
  targetDate: string; 
  hoursPerWeek: number;
  modules?: GoalModule[];
  createdAt: string; 
  updatedAt: string;
  isArchived?: boolean; 
  notes?: string; 
  resources?: Resource[];
  sharedWith?: string[];
  ownerName?: string;
}

export interface GoalTemplate {
  id: string;
  titleKey: string;
  descriptionKey: string;
  categoryKey: string;
  defaultHoursPerWeek: number;
  defaultTargetMonths: number;
  modules: Array<{
    titleKey: string;
    descriptionKey: string;
    tasks: Array<{
      titleKey: string;
      recurrence?: 'daily' | 'weekly' | 'once';
    }>;
  }>;
}

export interface NewGoalData {
  description: string;
  targetDate: string; 
  hoursPerWeek: number;
  notes?: string; 
}

export type NewTaskData = Omit<Partial<Task>, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'createdAtEpoch' | 'completed' | 'completedAt' | 'resources' | 'sharedWith' | 'ownerName'> & {
  title: string;
  priority: Priority;
};


export interface MappedGoalModuleForAI {
  title: string;
  description: string;
  status: GoalModule['status'];
  suggestedTasks: Array<{
    title: string;
    completed: boolean;
    recurrence?: SuggestedTask['recurrence'];
  }>;
}
export interface MappedGoalForAI {
  goalDescription: string;
  targetDate?: string; 
  modules: MappedGoalModuleForAI[];
}

export type UserSettingHabitWindowOption = "1" | "7" | "custom";

export interface UserSettings {
  syncMode?: "automatic" | "manual";
  habitTaskWindowOption: UserSettingHabitWindowOption;
  habitTaskCustomDays: number | null; 
  
  enableJournaling: boolean; 
  enableJournalAIPrompts?: boolean;

  enableTaskFeatures?: boolean; 
  enableFocusMode?: boolean;
  enableAITaskSuggestions?: boolean; 

  enableGoalFeatures?: boolean; 
  enableAISuggestedHabits?: boolean; 
  enableGoalHabitLinking?: boolean; 
  
  enableNotes?: boolean;
  enableHabits?: boolean;
  enableReports?: boolean;
  enableInsights?: boolean;
  enableInspirationMode?: boolean;
  enableQuickWinsMode?: boolean;
  enableAchievements?: boolean;
  enableInteractiveAssistant?: boolean;
}

export interface ChartDataPoint {
  name: string; 
  value: number; 
}

export interface NewResourceData {
  title: string;
  url: string;
  type: ResourceType;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  tags?: string[];
}

export interface NewNoteData {
  title: string;
  content: string;
  tags?: string[];
}

export interface JournalEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD format
  content: string;
  aiQuestion?: string; 
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface NewJournalEntryData {
  date: string; // YYYY-MM-DD format
  content: string;
  aiQuestion?: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  icon?: string; 
  color?: string; 
  goalId?: string; 
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface NewHabitData {
  name: string;
  icon?: string;
  color?: string;
  goalId?: string; 
}

export interface HabitLog {
  id: string; 
  userId: string;
  habitId: string;
  date: string; // YYYY-MM-DD format
  completed: boolean;
  notes?: string; 
  createdAt?: string; // ISO String
  updatedAt?: string; // ISO String
}

export interface NewHabitLogData {
  habitId: string;
  date: string; // YYYY-MM-DD format
  completed: boolean;
  notes?: string;
}

export type AchievementId =
  | 'FIRST_GOAL_COMPLETED'
  | 'COMPLETED_1_TASK'
  | 'COMPLETED_3_TASKS'
  | 'COMPLETED_5_TASKS'
  | 'HABIT_STREAK_3_DAYS'
  | 'HABIT_STREAK_7_DAYS'
  | 'GENERATED_1_REPORT'
  | 'GENERATED_3_REPORTS'
  | 'JOURNAL_ENTRY_1'
  | 'NOTE_CREATED_1';

export interface AchievementDefinition {
  id: AchievementId;
  titleKey: string; 
  descriptionKey: string; 
  icon: string; 
  category: 'goals' | 'tasks' | 'habits' | 'reports' | 'journal' | 'notes' | 'general';
}

export interface UserAchievement {
  userId: string;
  achievementId: AchievementId;
  unlockedAt: string; // ISO string date
}

export interface GenerateFocusSessionSummaryInput {
  taskTitle: string;
  taskDescription?: string;
  sessionNotes?: string;
  language: "en" | "ar";
}

export interface GenerateFocusSessionSummaryOutput {
  summary: string;
}
