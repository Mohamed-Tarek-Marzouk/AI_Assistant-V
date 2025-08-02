
'use server';
/**
 * @fileOverview AI agent to generate a weekly-style progress report for a given goal.
 *
 * - generateWeeklyGoalReport - A function that takes a user's goal and generates a report.
 * - WeeklyGoalReportInput - The input type for the generateWeeklyGoalReport function.
 * - WeeklyGoalReportOutput - The return type for the generateWeeklyGoalReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { Goal, GoalModule, SuggestedTask } from '@/types'; // Assuming Goal types are defined

// Zod schema for a single suggested task (as part of the input Goal object)
const SuggestedTaskInputSchema = z.object({
  id: z.string(),
  title: z.string(),
  completed: z.boolean(),
  recurrence: z.enum(["daily", "weekly", "once"]).optional(),
});

// Zod schema for a single goal module (as part of the input Goal object)
const GoalModuleInputSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  suggestedTasks: z.array(SuggestedTaskInputSchema),
  status: z.enum(["pending", "in-progress", "completed"]),
});

// Input schema for the AI flow - the entire Goal object
const WeeklyGoalReportInputSchema = z.object({
  id: z.string(),
  userId: z.string(),
  description: z.string().describe('The detailed description of the long-term goal.'),
  targetDate: z.string().describe('The target completion date for the goal (ISO string).'),
  hoursPerWeek: z.number().describe('The number of hours the user can dedicate per week.'),
  modules: z.array(GoalModuleInputSchema).optional().describe('An array of modules, each representing a major step or phase towards achieving the goal, including their tasks and statuses.'),
  createdAt: z.string(),
  isArchived: z.boolean().optional(),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type WeeklyGoalReportInput = z.infer<typeof WeeklyGoalReportInputSchema>;


const WeeklyGoalReportOutputSchema = z.object({
  goalTitle: z.string().describe("The title/description of the goal this report is for."),
  reportDate: z.string().describe("The date the report was generated (ISO string)."),
  progressSummary: z.string().describe("A summary of the current progress, including status of modules and task completion. Frame this as a review of the 'past week's' apparent progress based on current state."),
  motivationalFeedback: z.string().describe("Encouraging words, insights, or tips based on the observed progress and pending work."),
  nextStepSuggestions: z.string().describe("Actionable suggestions for what the user could focus on in the 'coming week' to advance the goal."),
});
export type WeeklyGoalReportOutput = z.infer<typeof WeeklyGoalReportOutputSchema>;


export async function generateWeeklyGoalReport(input: WeeklyGoalReportInput): Promise<WeeklyGoalReportOutput> {
  return weeklyGoalReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'weeklyGoalReportPrompt',
  input: {schema: WeeklyGoalReportInputSchema.extend({ reportDateInternal: z.string() }) }, // Add reportDateInternal here
  output: {schema: WeeklyGoalReportOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are a supportive and insightful life coach. The user wants a 'weekly' progress report for their long-term goal.
Analyze the current state of their goal, including its modules and the completion status of suggested tasks.
Even though you don't know exactly when tasks were completed, frame your report as a review of recent progress and a look ahead.

Goal Details:
Title/Description: {{{description}}}
Target Completion Date: {{{targetDate}}}
Dedicated Hours Per Week: {{{hoursPerWeek}}}

Current State of Modules and Tasks:
{{#if modules}}
{{#each modules}}
Module: "{{this.title}}" (Status: {{this.status}})
  Description: {{this.description}}
  Tasks:
  {{#each this.suggestedTasks}}
  - {{this.title}} (Completed: {{this.completed}})
  {{/each}}
  {{#unless this.suggestedTasks}}
  No specific sub-tasks listed for this module yet.
  {{/unless}}
{{/each}}
{{else}}
This goal has not been broken down into modules yet.
{{/if}}

Report Date: {{reportDateInternal}}

Based on this information, please provide:
1.  'goalTitle': Reiterate the goal's main description.
2.  'reportDate': Use the provided report date: {{reportDateInternal}}.
3.  'progressSummary': Summarize the current overall progress. Mention which modules are pending, in-progress, or completed. Highlight the number of completed tasks. Frame this as if looking back on recent activity.
4.  'motivationalFeedback': Offer encouragement. If progress is good, acknowledge it. If there are many pending items, offer gentle motivation and perhaps a tip for staying on track.
5.  'nextStepSuggestions': Based on pending modules and tasks, suggest 2-3 concrete actions or focus areas for the upcoming week.
`,
});

const weeklyGoalReportFlow = ai.defineFlow(
  {
    name: 'weeklyGoalReportFlow',
    inputSchema: WeeklyGoalReportInputSchema,
    outputSchema: WeeklyGoalReportOutputSchema,
  },
  async (goalInput) => {
    const reportDateInternal = new Date().toISOString();
    const {output} = await prompt({...goalInput, reportDateInternal}); // Pass reportDateInternal to prompt
    if (!output) {
      throw new Error('AI failed to generate the weekly goal report.');
    }
    // Ensure goalTitle and reportDate are correctly passed through or set.
    return {
        ...output,
        goalTitle: goalInput.description, // Directly use the input goal description
        reportDate: reportDateInternal, // Ensure the report date is the current date
    };
  }
);
