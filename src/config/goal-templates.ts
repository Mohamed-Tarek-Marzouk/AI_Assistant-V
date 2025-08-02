
import type { GoalTemplate } from '@/types';

export const goalTemplates: GoalTemplate[] = [
  {
    id: 'template-get-fit',
    titleKey: 'goalTemplate_getFit_title',
    descriptionKey: 'goalTemplate_getFit_desc',
    categoryKey: 'health_fitness',
    defaultHoursPerWeek: 5,
    defaultTargetMonths: 6,
    modules: [
      {
        titleKey: 'goalTemplate_getFit_mod1_title',
        descriptionKey: 'goalTemplate_getFit_mod1_desc',
        tasks: [
          { titleKey: 'goalTemplate_getFit_mod1_task1', recurrence: 'once' },
          { titleKey: 'goalTemplate_getFit_mod1_task2', recurrence: 'once' },
          { titleKey: 'goalTemplate_getFit_mod1_task3', recurrence: 'daily' },
        ]
      },
      {
        titleKey: 'goalTemplate_getFit_mod2_title',
        descriptionKey: 'goalTemplate_getFit_mod2_desc',
        tasks: [
          { titleKey: 'goalTemplate_getFit_mod2_task1', recurrence: 'weekly' },
          { titleKey: 'goalTemplate_getFit_mod2_task2', recurrence: 'weekly' },
          { titleKey: 'goalTemplate_getFit_mod2_task3' },
        ]
      },
      {
        titleKey: 'goalTemplate_getFit_mod3_title',
        descriptionKey: 'goalTemplate_getFit_mod3_desc',
        tasks: [
          { titleKey: 'goalTemplate_getFit_mod3_task1', recurrence: 'daily' },
          { titleKey: 'goalTemplate_getFit_mod3_task2', recurrence: 'weekly' },
        ]
      },
    ]
  },
  {
    id: 'template-learn-language',
    titleKey: 'goalTemplate_learnLang_title',
    descriptionKey: 'goalTemplate_learnLang_desc',
    categoryKey: 'learning_skills',
    defaultHoursPerWeek: 7,
    defaultTargetMonths: 12,
    modules: [
      {
        titleKey: 'goalTemplate_learnLang_mod1_title',
        descriptionKey: 'goalTemplate_learnLang_mod1_desc',
        tasks: [
          { titleKey: 'goalTemplate_learnLang_mod1_task1', recurrence: 'once' },
          { titleKey: 'goalTemplate_learnLang_mod1_task2', recurrence: 'daily' },
          { titleKey: 'goalTemplate_learnLang_mod1_task3', recurrence: 'daily' },
        ]
      },
      {
        titleKey: 'goalTemplate_learnLang_mod2_title',
        descriptionKey: 'goalTemplate_learnLang_mod2_desc',
        tasks: [
          { titleKey: 'goalTemplate_learnLang_mod2_task1', recurrence: 'daily' },
          { titleKey: 'goalTemplate_learnLang_mod2_task2', recurrence: 'weekly' },
          { titleKey: 'goalTemplate_learnLang_mod2_task3' },
        ]
      },
      {
        titleKey: 'goalTemplate_learnLang_mod3_title',
        descriptionKey: 'goalTemplate_learnLang_mod3_desc',
        tasks: [
          { titleKey: 'goalTemplate_learnLang_mod3_task1', recurrence: 'weekly' },
          { titleKey: 'goalTemplate_learnLang_mod3_task2' },
        ]
      },
    ]
  },
  {
    id: 'template-launch-side-project',
    titleKey: 'goalTemplate_launchProject_title',
    descriptionKey: 'goalTemplate_launchProject_desc',
    categoryKey: 'career_business',
    defaultHoursPerWeek: 10,
    defaultTargetMonths: 4,
    modules: [
      {
        titleKey: 'goalTemplate_launchProject_mod1_title',
        descriptionKey: 'goalTemplate_launchProject_mod1_desc',
        tasks: [
          { titleKey: 'goalTemplate_launchProject_mod1_task1' },
          { titleKey: 'goalTemplate_launchProject_mod1_task2' },
          { titleKey: 'goalTemplate_launchProject_mod1_task3' },
        ]
      },
      {
        titleKey: 'goalTemplate_launchProject_mod2_title',
        descriptionKey: 'goalTemplate_launchProject_mod2_desc',
        tasks: [
          { titleKey: 'goalTemplate_launchProject_mod2_task1' },
          { titleKey: 'goalTemplate_launchProject_mod2_task2', recurrence: 'weekly' },
          { titleKey: 'goalTemplate_launchProject_mod2_task3' },
        ]
      },
       {
        titleKey: 'goalTemplate_launchProject_mod3_title',
        descriptionKey: 'goalTemplate_launchProject_mod3_desc',
        tasks: [
          { titleKey: 'goalTemplate_launchProject_mod3_task1', recurrence: 'once' },
          { titleKey: 'goalTemplate_launchProject_mod3_task2' },
          { titleKey: 'goalTemplate_launchProject_mod3_task3', recurrence: 'weekly' },
        ]
      },
    ]
  }
];
