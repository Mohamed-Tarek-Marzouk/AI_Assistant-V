
'use server';

/**
 * @fileOverview A daily task suggestion AI agent.
 *
 * - suggestDailyTasks - A function that handles the task suggestion process.
 * - SuggestDailyTasksInput - The input type for the suggestDailyTasks function.
 * - SuggestDailyTasksOutput - The return type for the suggestDailyTasks function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { GoalModule, SuggestedTask } from '@/types'; // For recurrence enum

// Schema for an individual suggested task from a goal, including completion status
const GoalSuggestedTaskSchema = z.object({
  title: z.string().describe("Title of a suggested task for this module."),
  completed: z.boolean().describe("Whether this suggested task is marked as completed."),
  recurrence: z.enum(["daily", "weekly", "once"]).optional().describe("Recurrence of the task, if any (daily, weekly, once)."),
});

// Schema for a module's tasks, to be nested in ActiveGoalInputEntrySchema
const GoalModuleTaskSchema = z.object({
  title: z.string().describe("Title of the module."),
  description: z.string().describe("Description of the module."),
  status: z.enum(["pending", "in-progress", "completed"]).describe("Current status of the module (pending, in-progress, completed)."),
  suggestedTasks: z.array(GoalSuggestedTaskSchema)
    .describe("List of suggested tasks for this module, including their completion status and recurrence."),
});

// Schema for an active goal entry passed to the AI
const ActiveGoalInputEntrySchema = z.object({
  goalDescription: z.string().describe("The overall description of the long-term goal."),
  targetDate: z.string().optional().describe("The target completion date for the goal, for context."),
  modules: z.array(GoalModuleTaskSchema)
    .describe("Breakdown of the goal into modules, each with a status and a list of tasks with their completion status and recurrence."),
});

const SuggestDailyTasksInputSchema = z.object({
  userDescription: z
    .string()
    .describe('Description of the user, their role, and responsibilities.'),
  pastTasks: z.array(z.string()).describe('List of tasks completed in the past.'),
  currentTime: z.string().describe('The current date and time.'),
  activeGoals: z.array(ActiveGoalInputEntrySchema).optional().describe(
    "The user's active long-term goals, broken down into modules (with status) and suggested tasks (with completion status and recurrence). Analyze these carefully to suggest the next logical steps."
  ),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type SuggestDailyTasksInput = z.infer<typeof SuggestDailyTasksInputSchema>;

const SuggestDailyTasksOutputSchema = z.object({
  suggestedTasks: z.array(z.string()).min(1).max(5).describe('List of 1 to 5 tasks suggested for the day.'),
});
export type SuggestDailyTasksOutput = z.infer<typeof SuggestDailyTasksOutputSchema>;

export async function suggestDailyTasks(input: SuggestDailyTasksInput): Promise<SuggestDailyTasksOutput> {
  return suggestDailyTasksFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestDailyTasksPrompt',
  input: {schema: SuggestDailyTasksInputSchema},
  output: {schema: SuggestDailyTasksOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are an intelligent personal productivity assistant. Your main objective is to suggest a short list of 1-5 actionable tasks for the user for TODAY.
Prioritize suggestions based on the user's active long-term goals and their current progress.

User Description (General Context): {{{userDescription}}}
Past Tasks (Recently Completed):
{{#if pastTasks}}
{{#each pastTasks}}- {{{this}}}\n{{/each}}
{{else}}
- No recent tasks provided.
{{/if}}
Current Time: {{{currentTime}}}

{{#if activeGoals}}
User's Active Long-Term Goals & Current Progress:
{{#each activeGoals}}
Goal: "{{this.goalDescription}}" (Target: {{this.targetDate}})
  Modules:
  {{#each this.modules}}
  - Module: "{{this.title}}" (Status: {{this.status}})
    Description: {{this.description}}
    Tasks within this module:
    {{#each this.suggestedTasks}}
    * "{{this.title}}" (Completed: {{this.completed}}{{#if this.recurrence}}, Recurrence: {{this.recurrence}}{{/if}})
    {{/each}}
    {{#unless this.suggestedTasks}}
    (No specific task ideas listed for this module)
    {{/unless}}
  {{/each}}
  {{#unless this.modules}}
  (This goal has no modules yet)
  {{/unless}}
{{/each}}
{{else}}
User has no active long-term goals specified with progress.
{{/if}}

Task Suggestion Strategy:
1.  **Focus on Active Goals First**: If there are active goals with modules:
    a.  Identify the first module that is NOT 'completed'. This is the current "active module".
    b.  Within this active module, look for the first few 'suggestedTasks' that are marked 'completed: false'.
    c.  Suggest 1-2 tasks for TODAY that are DIRECTLY derived from these uncompleted module tasks. If a task has "daily" recurrence and isn't complete, it's a strong candidate. If it's "once" and not complete, it's also a strong candidate if it's the next logical step.
    d.  If all tasks in the current active module are 'completed', move to the next module in sequence and repeat.
2.  **General Tasks**: If all goals/modules are complete, or if no goals are provided, or if you need more tasks to reach a list of 3-5, suggest general tasks based on the 'userDescription' and 'pastTasks'. These should be relevant and varied.
3.  **Mix and Balance**: Aim for a balanced list. If goal-related tasks are suggested, you can add 1-2 general tasks for variety if appropriate.
4.  **Actionable & Today-Focused**: Tasks should be specific and something the user can reasonably do today.
5.  **Brevity**: Keep task titles concise.

Output a JSON object with a 'suggestedTasks' array containing 1 to 5 task strings.
Example Output (if language is 'en'): { "suggestedTasks": ["Follow up on email from John", "Draft outline for Chapter 1 (from 'Write Novel' goal)", "Review Spanish vocabulary for 15 minutes (from 'Learn Spanish' goal)"] }
`,
});

const suggestDailyTasksFlow = ai.defineFlow(
  {
    name: 'suggestDailyTasksFlow',
    inputSchema: SuggestDailyTasksInputSchema,
    outputSchema: SuggestDailyTasksOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output || !output.suggestedTasks || output.suggestedTasks.length === 0) {
        // Fallback or throw error
        console.warn("AI did not return suggested tasks or an empty list. Input:", input);
        // Potentially return a default task or throw, depending on desired strictness
        return { suggestedTasks: ["Review daily priorities and plan your day."] };
    }
    return output;
  }
);
