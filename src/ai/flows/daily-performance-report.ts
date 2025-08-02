
'use server';

/**
 * @fileOverview Generates a daily performance report with completed and pending tasks, and AI-generated tips.
 *
 * - generateDailyReport - A function that generates the daily performance report.
 * - DailyReportInput - The input type for the generateDailyReport function.
 * - DailyReportOutput - The return type for the generateDailyReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DailyReportInputSchema = z.object({
  completedTasks: z.array(z.string()).describe('A list of completed tasks for the day.'),
  pendingTasks: z.array(z.string()).describe('A list of pending tasks for the day.'),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
  // upcomingTasks: z.array(z.string()).optional().describe('A snapshot of a few upcoming tasks for context.'), // This was in the component but not used in prompt
});
export type DailyReportInput = z.infer<typeof DailyReportInputSchema>;

const DailyReportOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the day including completed and pending tasks, written in simple and motivating language.'),
  aiInsights: z.string().describe('Encouraging or guiding feedback based on the day\'s task performance. This should be smart and personalized if possible.'),
  suggestionsForNextDay: z.string().describe('Actionable suggestions for tasks or focus areas for the next day.'),
  aiTips: z.string().optional().describe('Legacy field for AI-generated tips for improving productivity.'), // Keep for potential fallback
});
export type DailyReportOutput = z.infer<typeof DailyReportOutputSchema>;

export async function generateDailyReport(input: DailyReportInput): Promise<DailyReportOutput> {
  return dailyReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dailyReportPrompt',
  input: {schema: DailyReportInputSchema},
  output: {schema: DailyReportOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are a personal productivity assistant. Your goal is to generate a comprehensive daily performance report.

Today's Task Status:
Completed Tasks:
{{#if completedTasks}}
{{#each completedTasks}}- {{this}}\n{{/each}}
{{else}}
- No tasks marked as completed today.
{{/if}}

Pending Tasks:
{{#if pendingTasks}}
{{#each pendingTasks}}- {{this}}\n{{/each}}
{{else}}
- No tasks currently pending.
{{/if}}

{{#if upcomingTasks}}
Upcoming Tasks (for your context, to help shape suggestions):
{{#each upcomingTasks}}- {{this}}\n{{/each}}
{{/if}}

Based on this information, please provide the following:
1.  'summary': A concise summary of the day's accomplishments and pending items. Write in simple and motivating language.
2.  'aiInsights': Provide encouraging or guiding feedback. Be smart and insightful. For example, if many tasks were completed, acknowledge the productivity. If many are pending, offer gentle encouragement or a tip for focus.
3.  'suggestionsForNextDay': Offer 2-3 specific and actionable suggestions for what the user could focus on or do next. These can be related to pending tasks or general productivity.
`,
});

const dailyReportFlow = ai.defineFlow(
  {
    name: 'dailyReportFlow',
    inputSchema: DailyReportInputSchema,
    outputSchema: DailyReportOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
        throw new Error('AI failed to generate the daily report.');
    }
    return output;
  }
);
