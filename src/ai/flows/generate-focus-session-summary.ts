
'use server';
/**
 * @fileOverview Generates a summary for a completed focus session.
 *
 * - generateFocusSessionSummary - A function that generates a summary based on task details and user notes.
 * - GenerateFocusSessionSummaryInput - The input type for the generateFocusSessionSummary function.
 * - GenerateFocusSessionSummaryOutput - The return type for the generateFocusSessionSummary function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { GenerateFocusSessionSummaryInput, GenerateFocusSessionSummaryOutput } from '@/types';

const GenerateFocusSessionSummaryInputSchema = z.object({
  taskTitle: z.string().describe("The title of the task that was focused on."),
  taskDescription: z.string().optional().describe("The original description of the task, if available."),
  sessionNotes: z.string().optional().describe("User's notes about what they accomplished or any challenges faced during the focus session."),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response.").default("en"),
});

const GenerateFocusSessionSummaryOutputSchema = z.object({
  summary: z.string().describe("A concise, encouraging summary of the focus session's achievements or progress."),
});

export async function generateFocusSessionSummary(input: GenerateFocusSessionSummaryInput): Promise<GenerateFocusSessionSummaryOutput> {
  return generateFocusSessionSummaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFocusSessionSummaryPrompt',
  input: { schema: GenerateFocusSessionSummaryInputSchema },
  output: { schema: GenerateFocusSessionSummaryOutputSchema },
  prompt: `IMPORTANT: Your entire response, especially the 'summary', MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the summary in Arabic.
If '{{language}}' is 'en', generate the summary in English.
---
You are a supportive productivity assistant. A user has just completed a focus session.
Based on the task they were working on and their notes from the session, provide a brief (1-2 sentences), encouraging summary of what they likely accomplished or the progress they made.

Task Title: {{{taskTitle}}}
{{#if taskDescription}}Task Description: {{{taskDescription}}}{{/if}}

User's Notes from the Session:
{{#if sessionNotes}}
{{{sessionNotes}}}
{{else}}
User did not provide specific notes for this session.
{{/if}}

Generate a concise, positive summary of the session. If the user provided notes, incorporate them. If not, infer potential progress based on the task title/description.
Example (if user notes provided and language 'en'): "Great job making headway on '{{taskTitle}}'! It sounds like you successfully tackled [key point from notes] and are moving closer to completion."
Example (if no user notes and language 'en'): "Excellent focus on '{{taskTitle}}'! You've dedicated solid time to this, which is a great step forward."
Example (if no user notes and language 'ar' for task "إنهاء الفصل الأول"): "تركيز ممتاز على 'إنهاء الفصل الأول'! لقد خصصت وقتًا جيدًا لهذا، وهي خطوة رائعة للأمام."
`,
});

const generateFocusSessionSummaryFlow = ai.defineFlow(
  {
    name: 'generateFocusSessionSummaryFlow',
    inputSchema: GenerateFocusSessionSummaryInputSchema,
    outputSchema: GenerateFocusSessionSummaryOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output || !output.summary) {
      const fallbackSummary = input.language === 'ar' 
        ? "عمل رائع في هذه الجلسة المركزة!" 
        : "Great work on this focus session!";
      return { summary: fallbackSummary };
    }
    return output;
  }
);
