
'use server';
/**
 * @fileOverview AI agent to suggest daily habits for achieving a long-term goal.
 *
 * - generateDailyHabits - A function that takes a user's goal details and suggests daily habits.
 * - DailyHabitInput - The input type for the generateDailyHabits function.
 * - DailyHabitOutput - The return type for the generateDailyHabits function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GoalModuleHabitInputSchema = z.object({
  title: z.string().describe("Title of the goal module."),
  description: z.string().describe("Description of the goal module."),
  suggestedTasks: z.array(z.string()).describe("List of suggested task titles for this module."),
});

const DailyHabitInputSchema = z.object({
  goalDescription: z.string().describe("The overall description of the long-term goal."),
  goalModules: z.array(GoalModuleHabitInputSchema)
    .describe("Breakdown of the goal into modules, including their titles, descriptions, and suggested task titles. The AI should consider these to derive relevant daily habits."),
  currentDate: z.string().describe("The current date (ISO string), for context if needed."),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type DailyHabitInput = z.infer<typeof DailyHabitInputSchema>;

const SuggestedHabitObjectSchema = z.object({
  text: z.string().describe("The descriptive text of the suggested habit."),
  recurrence: z.enum(["daily", "weekly", "once"]).optional().describe("Suggested recurrence for the habit (e.g., 'daily', 'weekly', 'once' for a setup action). Omit if not strongly applicable or if it's a general tip rather than a recurring action."),
});

const DailyHabitOutputSchema = z.object({
  suggestedHabits: z.array(SuggestedHabitObjectSchema)
    .min(1)
    .max(3)
    .describe('An array of 1 to 3 habit objects. Each object should have a "text" field for the habit description and an optional "recurrence" field (values: "daily", "weekly", "once").'),
});
export type DailyHabitOutput = z.infer<typeof DailyHabitOutputSchema>;

export async function generateDailyHabits(input: DailyHabitInput): Promise<DailyHabitOutput> {
  return dailyHabitSuggesterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dailyHabitSuggesterPrompt',
  input: {schema: DailyHabitInputSchema},
  output: {schema: DailyHabitOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are an expert productivity coach. Your task is to suggest 1 to 3 small, actionable habits that a user can perform to make progress towards their long-term goal. These habits should be complementary to the goal's modules and tasks, not just rephrasing them. They should be easy to integrate into a routine.

User's Goal:
Description: {{{goalDescription}}}
Current Date: {{{currentDate}}}

Goal Modules and Their Tasks (for context):
{{#each goalModules}}
- Module: "{{this.title}}" ({{this.description}})
  Associated task ideas for this module:
  {{#each this.suggestedTasks}}
  * {{this}}
  {{/each}}
  {{#unless this.suggestedTasks}}
  (No specific task ideas listed for this module)
  {{/unless}}
{{/each}}

Based on the overall goal and its breakdown, please suggest 1 to 3 distinct habits.
For each habit, provide its descriptive text.
Also, for each habit, if applicable, suggest a 'recurrence':
- 'daily': If the habit is best performed every day.
- 'weekly': If the habit is best performed once a week.
- 'once': If it's a one-time setup action crucial for establishing a routine (e.g., "Set up a dedicated study space for English").
- If a specific recurrence isn't strongly implied or it's more of a general tip, you can omit the 'recurrence' field for that habit.

Example for 'Learn Spanish' (if language is 'en'):
[
  { "text": "Review 10 Spanish vocabulary words", "recurrence": "daily" },
  { "text": "Listen to a 5-minute Spanish podcast", "recurrence": "daily" },
  { "text": "Dedicate one hour to a Spanish grammar lesson", "recurrence": "weekly" }
]
Example for 'Write a Novel' (if language is 'en'):
[
  { "text": "Write 200 words every morning", "recurrence": "daily" },
  { "text": "Read a chapter from a similar genre book", "recurrence": "daily" },
  { "text": "Spend 15 minutes outlining plot points", "recurrence": "weekly" }
]

Output the result in the specified JSON format. The 'suggestedHabits' should be an array of objects, each with a 'text' field and an optional 'recurrence' field.
`,
});

const dailyHabitSuggesterFlow = ai.defineFlow(
  {
    name: 'dailyHabitSuggesterFlow',
    inputSchema: DailyHabitInputSchema,
    outputSchema: DailyHabitOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output || !output.suggestedHabits) {
      throw new Error('AI failed to generate daily habit suggestions or returned an invalid structure.');
    }
    return output;
  }
);
