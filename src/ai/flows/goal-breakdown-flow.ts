
'use server';
/**
 * @fileOverview AI agent to break down long-term goals into manageable modules and tasks.
 *
 * - breakdownGoalIntoModules - A function that takes a user's goal and breaks it down.
 * - GoalBreakdownInput - The input type for the breakdownGoalIntoModules function.
 * - GoalBreakdownOutput - The return type for the breakdownGoalIntoModules function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { GoalModule, SuggestedTask } from '@/types'; // Import GoalModule and SuggestedTask type

const GoalBreakdownInputSchema = z.object({
  goalDescription: z.string().describe('The detailed description of the long-term goal.'),
  targetDate: z.string().describe('The target completion date for the goal (ISO string).'),
  hoursPerWeek: z.number().describe('The number of hours the user can dedicate per week.'),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type GoalBreakdownInput = z.infer<typeof GoalBreakdownInputSchema>;

// Schema for an individual suggested task
const SuggestedTaskSchema = z.object({
  id: z.string().describe("A unique identifier for the task (e.g., module-1-task-1). This will be programmatically ensured if not perfectly unique from AI."),
  title: z.string().describe('A specific, actionable task title for this module.'),
  recurrence: z.enum(["daily", "weekly", "once"]).optional().describe("If this specific task represents a recurring action (e.g., 'daily practice', 'weekly review') or a one-time setup action, specify its recurrence. Omit if it's a general task without inherent recurrence."),
  // 'completed' will be defaulted to false by the application, AI doesn't need to set it.
});

const GoalModuleSchema = z.object({
  id: z.string().describe('A unique identifier for the module (e.g., module-1).'),
  title: z.string().describe('A concise title for this module (e.g., "Learn HTML Basics", "Advanced CSS Techniques").'),
  description: z.string().describe('A brief description of what this module covers and its purpose towards the main goal.'),
  suggestedTasks: z.array(SuggestedTaskSchema.omit({ id: true }).extend({ 
      title: z.string(),
      recurrence: z.enum(["daily", "weekly", "once"]).optional() 
  })).describe('A list of 3-5 specific, actionable task titles for this module. For each task, also specify an optional "recurrence" if it is inherently daily, weekly, or a one-time setup. The application will assign IDs and default completion status.'),
  // 'status' will be defaulted to "pending" by the application.
});

const GoalBreakdownOutputSchema = z.object({
  modules: z.array(GoalModuleSchema).describe('An array of modules, each representing a major step or phase towards achieving the goal. Aim for 3-7 modules depending on goal complexity.'),
});
export type GoalBreakdownOutput = z.infer<typeof GoalBreakdownOutputSchema>;


export async function breakdownGoalIntoModules(input: GoalBreakdownInput): Promise<{ modules: GoalModule[] }> {
  return goalBreakdownFlow(input);
}

const prompt = ai.definePrompt({
  name: 'goalBreakdownPrompt',
  input: {schema: GoalBreakdownInputSchema},
  output: {schema: GoalBreakdownOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are an expert life coach and project manager. Your task is to help a user break down their long-term goal into manageable modules and suggest actionable tasks for each module.

User's Goal:
Description: {{{goalDescription}}}
Target Completion Date: {{{targetDate}}}
Available Hours Per Week: {{{hoursPerWeek}}}

Based on this information, please:
1.  Divide the main goal into a logical sequence of 3 to 7 distinct modules.
2.  For each module:
    a.  Provide a unique 'id' (e.g., "module-1", "module-2"). This ID should be unique across all modules for this goal.
    b.  Write a clear and concise 'title'.
    c.  Write a brief 'description' (1-2 sentences) explaining what the module covers and its importance.
    d.  Suggest a list of 3-5 'suggestedTasks'. Each task should be an object containing:
        i.  A 'title' string: specific and actionable (e.g., "Complete HTML fundamentals course", "Build 3 simple web pages").
        ii. An optional 'recurrence' field: If the task is something that should be done "daily" (e.g., "Practice coding for 30 minutes"), "weekly" (e.g., "Review week's progress"), or "once" (e.g., "Set up development environment"), please specify. Omit 'recurrence' if the task is a general one-off item within the module without inherent regular repetition.
        The application will handle assigning unique IDs and completion status to these tasks.

Consider the timeline (targetDate) and weekly hours (hoursPerWeek) to ensure the breakdown is realistic. The modules should logically progress towards the main goal.

Output the result in the specified JSON format. Ensure 'suggestedTasks' is an array of objects, each with a 'title' field and an optional 'recurrence' field.
`,
});

const goalBreakdownFlow = ai.defineFlow(
  {
    name: 'goalBreakdownFlow',
    inputSchema: GoalBreakdownInputSchema,
    outputSchema: z.custom<GoalModule[]>(), 
  },
  async (input): Promise<{ modules: GoalModule[] }> => {
    let output;
    try {
        const promptResponse = await prompt(input);
        output = promptResponse.output;
    } catch (e: any) {
        console.error("AI prompt execution failed in goalBreakdownFlow:", e);
        throw new Error(`AI service failed to process the goal breakdown request. Details: ${e.message || 'Unknown error'}`);
    }
    
    if (!output || !output.modules) {
      throw new Error('AI failed to generate goal breakdown or returned an invalid structure.');
    }

    const processedModules: GoalModule[] = output.modules.map((aiModule, moduleIndex) => {
      const moduleId = aiModule.id || `module-${moduleIndex + 1}`;
      return {
        id: moduleId,
        title: aiModule.title,
        description: aiModule.description,
        status: "pending",
        suggestedTasks: aiModule.suggestedTasks.map((aiTask, taskIndex) => ({
          id: `${moduleId}-task-${taskIndex + 1}`,
          title: aiTask.title,
          completed: false,
          recurrence: aiTask.recurrence, // Pass through the recurrence
        })),
      };
    });

    return { modules: processedModules };
  }
);
