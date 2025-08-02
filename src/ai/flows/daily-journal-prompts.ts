
'use server';
/**
 * @fileOverview Generates daily journal prompts.
 *
 * - generateDailyJournalPrompts - A function that generates prompts for daily journaling.
 * - DailyJournalPromptsInput - The input type for the generateDailyJournalPrompts function.
 * - DailyJournalPromptsOutput - The return type for the generateDailyJournalPrompts function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DailyJournalPromptsInputSchema = z.object({
  currentDate: z.string().describe("The current date (ISO string), for context if prompts should be date-sensitive, though generally they should be timeless reflections."),
  language: z.enum(["en", "ar"]).describe("The language for the AI's response, e.g., 'en' for English, 'ar' for Arabic.").optional().default("en"),
});
export type DailyJournalPromptsInput = z.infer<typeof DailyJournalPromptsInputSchema>;

const DailyJournalPromptsOutputSchema = z.object({
  prompts: z.array(z.string()).min(2).max(4).describe('An array of 2 to 4 distinct, reflective journal prompts or questions. ALL prompts MUST be in the language specified by the input `language` parameter.'),
});
export type DailyJournalPromptsOutput = z.infer<typeof DailyJournalPromptsOutputSchema>;

export async function generateDailyJournalPrompts(input: DailyJournalPromptsInput): Promise<DailyJournalPromptsOutput> {
  return dailyJournalPromptsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dailyJournalPromptsGenerator',
  input: {schema: DailyJournalPromptsInputSchema},
  output: {schema: DailyJournalPromptsOutputSchema},
  prompt: `CRITICAL INSTRUCTION: Your entire response, especially the content of the 'prompts' array, MUST be strictly in the language specified by the '{{language}}' input parameter.
If '{{language}}' is 'ar', generate the entire response text, including all prompts, in Arabic.
If '{{language}}' is 'en', generate the entire response text, including all prompts, in English.
DO NOT mix languages.
---
You are a thoughtful assistant designed to provide inspiring and reflective journal prompts.
Today's date (for context, but prompts should be generally applicable): {{{currentDate}}}

Please generate 2 to 4 distinct journal prompts. These prompts should encourage self-reflection, gratitude, planning, or creative thinking. They should be open-ended.

Examples (if language is 'en'):
- "What was one moment today that made you smile?"
- "What's one small step you can take tomorrow towards a larger goal?"
- "Describe a challenge you faced recently and how you overcame it, or what you learned from it."
- "If you could give one piece of advice to your younger self, what would it be and why?"
- "What are you most grateful for right now?"
- "What's something new you learned or discovered today?"

Examples (if language is 'ar'):
- "ما هي اللحظة التي جعلتك تبتسم اليوم؟"
- "ما هي خطوة صغيرة يمكنك اتخاذها غدًا نحو هدف أكبر؟"
- "صف تحديًا واجهته مؤخرًا وكيف تغلبت عليه، أو ماذا تعلمت منه؟"
- "إذا كان بإمكانك تقديم نصيحة واحدة لنفسك الأصغر سنًا، ماذا ستكون ولماذا؟"
- "ما هو أكثر شيء تشعر بالامتنان تجاهه الآن؟"
- "ما هو الشيء الجديد الذي تعلمته أو اكتشفته اليوم؟"

Output the result in the specified JSON format. The 'prompts' array must contain strings exclusively in the '{{language}}' language.
`,
});

const dailyJournalPromptsFlow = ai.defineFlow(
  {
    name: 'dailyJournalPromptsFlow',
    inputSchema: DailyJournalPromptsInputSchema,
    outputSchema: DailyJournalPromptsOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output || !output.prompts || output.prompts.length === 0) {
      console.warn("AI did not return journal prompts. Input:", input);
      const fallbackPrompts = input.language === 'ar' 
        ? ["ما هو الشيء الذي جعلك فخوراً بنفسك اليوم؟", "ما هو هدفك الرئيسي لهذا الأسبوع؟"]
        : ["What made you proud of yourself today?", "What's your main goal for this week?"];
      return { prompts: fallbackPrompts };
    }
    return output;
  }
);
