
'use server';
/**
 * @fileOverview Generates a daily tip or new idea based on user context and goal progress.
 *
 * - generateDailyTip - A function that generates the daily tip.
 * - DailyTipInput - The input type for the generateDailyTip function.
 * - DailyTipOutput - The return type for the generateDailyTip function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { GoalModule, SuggestedTask } from '@/types'; // For recurrence enum

// Schema for an individual suggested task from a goal, including completion status
const GoalSuggestedTaskSchemaForTip = z.object({
  title: z.string().describe("Title of a suggested task for this module."),
  completed: z.boolean().describe("Whether this suggested task is marked as completed."),
  recurrence: z.enum(["daily", "weekly", "once"]).optional().describe("Recurrence of the task, if any (daily, weekly, once)."),
});

// Schema for a module's tasks, to be nested in ActiveGoalInputEntrySchemaForTip
const GoalModuleTaskSchemaForTip = z.object({
  title: z.string().describe("Title of the module."),
  description: z.string().describe("Description of the module."),
  status: z.enum(["pending", "in-progress", "completed"]).describe("Current status of the module (pending, in-progress, completed)."),
  suggestedTasks: z.array(GoalSuggestedTaskSchemaForTip)
    .describe("List of suggested tasks for this module, including their completion status and recurrence."),
});

// Schema for an active goal entry passed to the AI
const ActiveGoalInputEntrySchemaForTip = z.object({
  goalDescription: z.string().describe("The overall description of the long-term goal."),
  targetDate: z.string().optional().describe("The target completion date for the goal, for context."),
  modules: z.array(GoalModuleTaskSchemaForTip)
    .describe("Breakdown of the goal into modules, each with a status and a list of tasks with their completion status and recurrence."),
});


const DailyTipInputSchema = z.object({
  userContextDescription: z.string().describe("A brief description of the user's general interests or focus area, e.g., 'productivity and web development'."),
  recentTaskTitles: z.array(z.string()).optional().describe('A list of titles from recently active or completed tasks.'),
  activeGoals: z.array(ActiveGoalInputEntrySchemaForTip).optional().describe("The user's active long-term goals, their modules (with status), and tasks (with completion status). Use this to provide a tip relevant to their current progress."),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type DailyTipInput = z.infer<typeof DailyTipInputSchema>;

const DailyTipOutputSchema = z.object({
  tip: z.string().describe('A single, concise, and actionable daily tip or new idea. This tip MUST be in the language specified by the input `language` parameter.'),
});
export type DailyTipOutput = z.infer<typeof DailyTipOutputSchema>;

export async function generateDailyTip(input: DailyTipInput): Promise<DailyTipOutput> {
  return dailyTipFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dailyTipPrompt',
  input: {schema: DailyTipInputSchema},
  output: {schema: DailyTipOutputSchema},
  prompt: `IMPORTANT: Your entire response, especially the content of the 'tip' field, MUST be strictly in the language specified by the '{{language}}' input parameter.
If '{{language}}' is 'ar', generate the tip in Arabic.
If '{{language}}' is 'en', generate the tip in English.
DO NOT mix languages.
---
You are a helpful and insightful assistant. Your goal is to provide a single, concise, and actionable daily tip or a new idea to the user.
Base your suggestion on the user's general context, their recent tasks, and their active long-term goals, including the progress on those goals.
The tip should be encouraging and relevant. Avoid generic advice.

User Context: {{{userContextDescription}}}

{{#if recentTaskTitles}}
Recent Task Focus:
{{#each recentTaskTitles}}- {{{this}}}\n{{/each}}
{{/if}}

{{#if activeGoals}}
Active Long-Term Goals & Progress:
{{#each activeGoals}}
- Goal: "{{this.goalDescription}}" (Target: {{this.targetDate}})
  Modules:
  {{#each this.modules}}
  * Module: "{{this.title}}" (Status: {{this.status}}) - {{this.description}}
    Tasks for this module:
    {{#each this.suggestedTasks}}
    - "{{this.title}}" (Completed: {{this.completed}})
    {{/each}}
    {{#unless this.suggestedTasks}}(No specific task ideas listed for this module){{/unless}}
  {{/each}}
  {{#unless this.modules}}(This goal has no modules yet){{/unless}}
{{/each}}
{{/if}}

Based on this, especially considering any active goals and their current stage (e.g., next uncompleted task in an active module), provide one daily tip or idea.
If a user is working on a specific module, a tip related to that module or its tasks would be highly relevant.
Example: If goal is "Learn Guitar" and active module is "Basic Chords" with task "Practice C Major chord" uncompleted, a tip could be "Try transitioning between G Major and C Major chords for 5 minutes today!"
Example: If a user just completed a module, a tip could be "Great job completing the '{{module.title}}' module! Take a moment to review what you learned before diving into the next stage."

Provide one daily tip or idea:`,
});

const dailyTipFlow = ai.defineFlow(
  {
    name: 'dailyTipFlow',
    inputSchema: DailyTipInputSchema,
    outputSchema: DailyTipOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output || !output.tip) {
      console.warn("AI did not return a daily tip. Input:", input);
      // Fallback tip
      const fallbackTip = input.language === 'ar' ? "راجع أولوياتك اليومية وخطط ليومك." : "Review your daily priorities and plan your day.";
      return { tip: fallbackTip };
    }
    return output;
  }
);
