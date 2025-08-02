
import type { AchievementDefinition, AchievementId } from '@/types';

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  { 
    id: 'FIRST_GOAL_COMPLETED', 
    titleKey: 'achFirstGoalTitle', 
    descriptionKey: 'achFirstGoalDesc', 
    icon: 'Trophy', 
    category: 'goals' 
  },
  { 
    id: 'COMPLETED_1_TASK', 
    titleKey: 'achCompleted1TaskTitle', 
    descriptionKey: 'achCompleted1TaskDesc', 
    icon: 'CheckSquare', 
    category: 'tasks' 
  },
  { 
    id: 'COMPLETED_3_TASKS', 
    titleKey: 'achCompleted3TasksTitle', 
    descriptionKey: 'achCompleted3TasksDesc', 
    icon: 'ListChecks', 
    category: 'tasks' 
  },
  { 
    id: 'COMPLETED_5_TASKS', 
    titleKey: 'achCompleted5TasksTitle', 
    descriptionKey: 'achCompleted5TasksDesc', 
    icon: 'ClipboardCheck', 
    category: 'tasks' 
  },
  { 
    id: 'HABIT_STREAK_3_DAYS', 
    titleKey: 'achHabitStreak3DaysTitle', 
    descriptionKey: 'achHabitStreak3DaysDesc', 
    icon: 'Flame', 
    category: 'habits' 
  },
  { 
    id: 'HABIT_STREAK_7_DAYS', 
    titleKey: 'achHabitStreak7DaysTitle', 
    descriptionKey: 'achHabitStreak7DaysDesc', 
    icon: 'Sparkles', 
    category: 'habits' 
  },
  { 
    id: 'GENERATED_1_REPORT', 
    titleKey: 'achGenerated1ReportTitle', 
    descriptionKey: 'achGenerated1ReportDesc', 
    icon: 'ClipboardList', 
    category: 'reports' 
  },
  { 
    id: 'GENERATED_3_REPORTS', 
    titleKey: 'achGenerated3ReportsTitle', 
    descriptionKey: 'achGenerated3ReportsDesc', 
    icon: 'Files', 
    category: 'reports' 
  },
  {
    id: 'JOURNAL_ENTRY_1',
    titleKey: 'achJournalEntry1Title',
    descriptionKey: 'achJournalEntry1Desc',
    icon: 'BookOpenText',
    category: 'journal'
  },
  {
    id: 'NOTE_CREATED_1',
    titleKey: 'achNoteCreated1Title',
    descriptionKey: 'achNoteCreated1Desc',
    icon: 'StickyNote',
    category: 'notes'
  },
];
