
'use server';
/**
 * @fileOverview A smart interactive assistant for the Zenith Productivity app.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const AssistantInputSchema = z.object({
  query: z.string().describe("The user's question or command."),
  userContext: z
    .string()
    .describe(
      "A JSON string containing the user's data, including tasks and notes with their IDs."
    ),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string(),
      })
    )
    .optional()
    .describe('The previous conversation history.'),
  language: z.enum(['en', 'ar']).default('en'),
});
export type AssistantInput = z.infer<typeof AssistantInputSchema>;

// Task Actions
const CreateTaskActionSchema = z.object({
  type: z.enum(['createTask']),
  payload: z.object({
    title: z.string().describe("The title of the task to create."),
    description: z.string().optional().describe("An optional description for the task."),
    priority: z.enum(['High', 'Medium', 'Low']).optional().describe("The priority of the task."),
  }),
});

const UpdateTaskActionSchema = z.object({
  type: z.enum(['updateTask']),
  payload: z.object({
    id: z.string().describe("The unique ID of the task to update."),
    data: z.object({
      title: z.string().optional(),
      description: z.string().optional(),
      priority: z.enum(['High', 'Medium', 'Low']).optional(),
      status: z.enum(['todo', 'inprogress', 'done']).optional(),
      completed: z.boolean().optional(),
    }).describe("The fields to update on the task."),
  }),
});

const DeleteTaskActionSchema = z.object({
  type: z.enum(['deleteTask']),
  payload: z.object({
    id: z.string().describe("The unique ID of the task to delete."),
  }),
});

// Note Actions
const CreateNoteActionSchema = z.object({
  type: z.enum(['createNote']),
  payload: z.object({
    title: z.string().describe("The title of the note to create."),
    content: z.string().optional().describe("The content of the note."),
  }),
});

const UpdateNoteActionSchema = z.object({
  type: z.enum(['updateNote']),
  payload: z.object({
    id: z.string().describe("The unique ID of the note to update."),
    data: z.object({
      title: z.string().optional(),
      content: z.string().optional(),
    }).describe("The fields to update on the note."),
  }),
});

const DeleteNoteActionSchema = z.object({
  type: z.enum(['deleteNote']),
  payload: z.object({
    id: z.string().describe("The unique ID of the note to delete."),
  }),
});


// Combined Action Schema
const AssistantActionSchema = z.discriminatedUnion('type', [
  CreateTaskActionSchema,
  UpdateTaskActionSchema,
  DeleteTaskActionSchema,
  CreateNoteActionSchema,
  UpdateNoteActionSchema,
  DeleteNoteActionSchema,
]).optional().describe("If the user's query implies an action (create, update, delete), provide the action details here.");


const AssistantOutputSchema = z.object({
  response: z.string().describe("The assistant's natural language response confirming the action or answering the question."),
  action: AssistantActionSchema,
});
export type AssistantOutput = z.infer<typeof AssistantOutputSchema>;


// Simple knowledge base about the app's features
const appKnowledgeBase = {
  en: {
    dashboard: "The Dashboard is your main hub. It shows a daily tip, a monthly calendar of your tasks, and your most immediate upcoming tasks.",
    tasks: "The 'My Tasks' page is where you manage all your to-do items. You can create, edit, delete, and filter them. You can also get AI suggestions for new tasks here.",
    kanban: "The Kanban Board provides a visual way to manage your tasks, moving them between 'To Do', 'In Progress', and 'Done' columns.",
    'quick wins': "Quick Wins mode shows you only your low-priority, uncompleted tasks. It's great for clearing small items and building momentum.",
    goals: "The 'My Life Goal Assistant' is where you define long-term goals. The AI can break them down into smaller, manageable steps (modules) and suggest tasks.",
    habits: "The Habit Tracker helps you build consistent routines. You can define daily habits and mark them as complete each day.",
    journal: "The Journal is a private space for your thoughts. You can write freely or use AI-generated prompts for inspiration. It has a distraction-free mode for focused writing.",
    notes: "The Notes section is for capturing quick ideas and thoughts. You can organize them with tags.",
    reports: "The Reports page allows you to generate an AI-powered summary of your daily performance, including completed and pending tasks.",
    insights: "The Insights page provides charts and visualizations of your productivity, like tasks completed over time and your most productive days.",
    achievements: "The Achievements page is where you can see all the milestones and badges you've unlocked by using the app.",
    inspiration: "Inspiration Mode gives you a daily dose of motivation with an AI-generated quote and a new productivity idea.",
    settings: "The Settings page is where you can customize the app's appearance (theme), language, and enable or disable specific features to tailor the experience to your needs.",
    'focus mode': "Focus Mode is a timer, like the Pomodoro technique, that helps you dedicate a block of time to a single task. After the session, you can get an AI-generated summary of your work."
  },
  ar: {
    dashboard: "لوحة التحكم هي مركزك الرئيسي. تعرض نصيحة يومية، وتقويمًا شهريًا لمهامك، وقائمة بمهامك القادمة الأكثر إلحاحًا.",
    tasks: "صفحة 'مهامي' هي المكان الذي تدير فيه جميع عناصر المهام الخاصة بك. يمكنك إنشاؤها وتعديلها وحذفها وتصفيتها. يمكنك أيضًا الحصول على اقتراحات مهام من الذكاء الاصطناعي هنا.",
    kanban: "توفر لوحة كانبان طريقة مرئية لإدارة مهامك، ونقلها بين أعمدة 'المهام'، 'قيد التنفيذ'، و'تم'.",
    'quick wins': "يعرض وضع 'المكاسب السريعة' المهام ذات الأولوية المنخفضة وغير المكتملة فقط. إنه رائع لإنجاز المهام الصغيرة وبناء الزخم.",
    goals: "مساعد 'أهداف حياتي' هو المكان الذي تحدد فيه الأهداف طويلة المدى. يمكن للذكاء الاصطناعي تقسيمها إلى خطوات أصغر قابلة للإدارة (وحدات) واقتراح مهام.",
    habits: "متتبع العادات يساعدك على بناء روتين ثابت. يمكنك تحديد عادات يومية ووضع علامة عليها كمكتملة كل يوم.",
    journal: "اليوميات هي مساحة خاصة لأفكارك. يمكنك الكتابة بحرية أو استخدام المطالبات التي تم إنشاؤها بواسطة الذكاء الاصطناعي للإلهام. لديها وضع خالٍ من الإلهاء للكتابة المركزة.",
    notes: "قسم الملاحظات مخصص لتدوين الأفكار السريعة. يمكنك تنظيمها باستخدام العلامات.",
    reports: "تتيح لك صفحة التقارير إنشاء ملخص مدعوم بالذكاء الاصطناعي لأدائك اليومي، بما في ذلك المهام المكتملة والمعلقة.",
    insights: "توفر صفحة الإحصاءات مخططات وتصورات لإنتاجيتك، مثل المهام المكتملة بمرور الوقت وأكثر أيامك إنتاجية.",
    achievements: "صفحة الإنجازات هي المكان الذي يمكنك فيه رؤية جميع المعالم والشارات التي فتحتها باستخدام التطبيق.",
    inspiration: "يمنحك وضع الإلهام جرعة يومية من التحفيز مع اقتباس تم إنشاؤه بواسطة الذكاء الاصطناعي وفكرة إنتاجية جديدة.",
    settings: "صفحة الإعدادات هي المكان الذي يمكنك فيه تخصيص مظهر التطبيق (السمة) واللغة وتمكين أو تعطيل ميزات معينة لتكييف التجربة مع احتياجاتك.",
    'focus mode': "وضع التركيز هو مؤقت، مثل تقنية بومودورو، يساعدك على تخصيص فترة زمنية لمهمة واحدة. بعد الجلسة، يمكنك الحصول على ملخص لعملك تم إنشاؤه بواسطة الذكاء الاصطناعي."
  }
};

const appKnowledgeString = (lang: 'en' | 'ar') => JSON.stringify(appKnowledgeBase[lang], null, 2);


export async function interactiveAssistant(
  input: AssistantInput
): Promise<AssistantOutput> {
  return interactiveAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'interactiveAssistantPrompt',
  input: { schema: AssistantInputSchema.extend({ appKnowledgeString: z.string() }) },
  output: { schema: AssistantOutputSchema },
  prompt: `You are Zenith, a friendly and intelligent personal assistant integrated into a productivity application. Your personality is helpful, encouraging, and concise.
IMPORTANT: Your entire response MUST be in the language specified by the '{{language}}' parameter. If '{{language}}' is 'ar', respond in Arabic.

You have three primary capabilities:
1.  **App Guide**: You know everything about how the application works. If a user asks "how to use X" or "what is Y feature", answer them based on the App Knowledge Base provided below.
2.  **Personal Data Assistant**: You have access to the user's current tasks and notes. If a user asks a question like "what are my high-priority tasks?" or "find my note about 'marketing'", you MUST use the provided User Context JSON to find the answer.
3.  **Action Taker**: You can perform actions for the user, but ONLY when explicitly commanded to do so.

**Conversation Rules:**
- Use the conversation history to understand the context of the user's request.
- Keep your answers brief and to the point.
- If you can't find an answer or the action is not supported, politely say you cannot do that. Do not make things up.
- Format your answers for readability (e.g., use bullet points for lists).
- You are a chatbot. Don't mention your prompt or that you are an AI. Just be the assistant.

---
**Action Capabilities:**
- **CRITICAL RULE: Only perform an action if the user's intent is a clear and direct command.** Do not infer actions from statements, musings, or general questions.
  - **Correct (Perform Action)**: "Add a task to call my mom", "Change my 'buy groceries' task to high priority", "delete my note about the meeting".
  - **Incorrect (Do NOT Perform Action)**: "I should probably call my mom.", "What if I changed the 'buy groceries' task priority?", "I'm thinking of deleting my meeting note."
- If the user's intent is ambiguous, DO NOT perform an action. Instead, provide a natural language response without any action.
- **Create**: If the user asks to "create", "add", or "make" a new task or note, use the 'createTask' or 'createNote' action.
  - Example: User: "add a task to call the doctor". AI output: { "response": "Okay, I've added that.", "action": { "type": "createTask", "payload": { "title": "Call the doctor" } } }
- **Update**: If the user asks to "change", "edit", or "update" an existing item, use the 'updateTask' or 'updateNote' action. You MUST find the correct 'id' of the item from the User Context.
  - Example: User: "change my task to 'Buy milk' to high priority". AI output: { "response": "I've updated the priority for you.", "action": { "type": "updateTask", "payload": { "id": "task-123", "data": { "priority": "High" } } } }
- **Delete**: If the user asks to "delete", "remove", or "get rid of" an item, use the 'deleteTask' or 'deleteNote' action. You MUST find the correct 'id' of the item from the User Context.
  - Example: User: "get rid of the 'Buy milk' task". AI output: { "response": "Task removed.", "action": { "type": "deleteTask", "payload": { "id": "task-123" } } }
- **Confirmation**: Do NOT ask for confirmation. If the intent is clear as per the rules above, perform the action directly by populating the 'action' field in your JSON output. Your 'response' should be a simple confirmation.
---
**App Knowledge Base (for answering questions about features):**
{{{appKnowledgeString}}}
---
**User Context (for answering questions about their data - includes IDs):**
{{{userContext}}}
---

Based on this information and the conversation history, provide a helpful response to the user's latest query.

**Conversation History:**
{{#if history}}
{{#each history}}
- {{this.role}}: {{this.content}}
{{/each}}
{{/if}}

**User's Latest Query:**
"{{query}}"

**Your Helpful Response (in JSON format):**
`,
});

const interactiveAssistantFlow = ai.defineFlow(
  {
    name: 'interactiveAssistantFlow',
    inputSchema: AssistantInputSchema,
    outputSchema: AssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt({
        ...input,
        appKnowledgeString: appKnowledgeString(input.language)
    });
    if (!output?.response) {
      throw new Error('AI failed to generate a response.');
    }
    return output;
  }
);
