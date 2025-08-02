
'use server';
/**
 * @fileOverview Generates a daily motivational quote and a productivity idea.
 *
 * - generateInspiration - A function that generates inspirational content.
 * - InspirationInput - The input type for the generateInspiration function.
 * - InspirationOutput - The return type for the generateInspiration function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InspirationInputSchema = z.object({
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type InspirationInput = z.infer<typeof InspirationInputSchema>;

const InspirationOutputSchema = z.object({
  quote: z.object({
    text: z.string().describe("The text of the motivational quote."),
    author: z.string().describe("The author of the quote."),
  }).describe("A motivational or philosophical quote."),
  productivityIdea: z.object({
    title: z.string().describe("The title of the productivity idea."),
    description: z.string().describe("A brief description of the productivity idea, explaining how to implement it."),
  }).describe("A practical and actionable productivity idea or tip."),
});
export type InspirationOutput = z.infer<typeof InspirationOutputSchema>;

export async function generateInspiration(input: InspirationInput): Promise<InspirationOutput> {
  return inspirationGeneratorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'inspirationGeneratorPrompt',
  input: {schema: InspirationInputSchema},
  output: {schema: InspirationOutputSchema},
  prompt: `IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter.
If '{{language}}' is 'ar', generate the response in Arabic.
If '{{language}}' is 'en', generate the response in English.
---
You are an inspiring and wise assistant. Your task is to provide a user with a fresh dose of motivation and a practical idea for their day.

Please generate the following two items:
1.  A motivational quote: Find a unique and thought-provoking quote. It can be from a famous philosopher, writer, entrepreneur, or historical figure. Provide the quote text and the author's name.
2.  A productivity idea: Provide a simple, actionable productivity tip or idea. It should have a clear title and a short description explaining the concept. Examples include the 'Two-Minute Rule', 'Time Blocking', or 'Eating the Frog'. Avoid overly generic advice.

Example output for 'en':
{
  "quote": {
    "text": "The secret of getting ahead is getting started.",
    "author": "Mark Twain"
  },
  "productivityIdea": {
    "title": "The Ivy Lee Method",
    "description": "At the end of each day, write down the six most important things you need to accomplish tomorrow. Order them by importance. The next day, work on the first task until it's finished, then move to the next. This creates focus and clarity."
  }
}

Example output for 'ar':
{
  "quote": {
    "text": "سر المضي قدمًا هو البدء.",
    "author": "مارك توين"
  },
  "productivityIdea": {
    "title": "طريقة آيفي لي",
    "description": "في نهاية كل يوم، اكتب أهم ستة أشياء تحتاج لإنجازها غدًا. رتبها حسب الأهمية. في اليوم التالي، اعمل على المهمة الأولى حتى تنتهي، ثم انتقل إلى التالية. هذا يخلق التركيز والوضوح."
  }
}

Provide the response in the specified JSON format.
`,
});

const inspirationGeneratorFlow = ai.defineFlow(
  {
    name: 'inspirationGeneratorFlow',
    inputSchema: InspirationInputSchema,
    outputSchema: InspirationOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('AI failed to generate inspirational content.');
    }
    return output;
  }
);
