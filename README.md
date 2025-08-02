# Focusly - Stay on track, every day

Welcome to Focusly, a modern, AI-powered personal dashboard designed to help you organize your life, manage your tasks, and achieve your long-term goals with focus and clarity.

## Overview

Focusly is more than just a to-do list. It's an intelligent assistant that helps you:
- **Set & Conquer Goals**: Define your biggest ambitions and let our AI break them down into manageable steps and suggest supporting daily habits.
- **Master Your Day**: Manage tasks with powerful tools like a Kanban board, priority filters, and a "Quick Wins" mode for an instant productivity boost.
- **Gain Insight**: Visualize your progress with insightful charts and get AI-generated daily performance reports.
- **Reflect & Grow**: Use the journaling feature with AI-powered prompts to foster self-awareness and track your personal journey.
- **Stay Inspired**: Get a daily dose of motivation with AI-generated tips tailored to your current focus.

Our app is built with **offline-first capabilities**, ensuring you can access and manage your core data even without an internet connection.

## Technologies Used

- **Framework**: Next.js (App Router)
- **UI**: React, ShadCN UI, Tailwind CSS
- **AI**: Google's Gemini via Genkit
- **Authentication**: Firebase (Email/Password & Google Sign-In)
- **Database**: Firebase Firestore with offline persistence
- **State Management**: React Context API
- **Form Handling**: React Hook Form with Zod for validation
- **Charts & Data Viz**: Recharts
- **Icons**: Lucide React

## Key Features

### 🎯 Feature: Goals Management
**Industry / User Perspective:**
This feature allows users to set long-term goals (e.g., learning English within one year). The AI generates a personalized roadmap by breaking the goal into smaller milestones and daily tasks, helping users stay consistent and track their progress step by step.

**Developer / Technical Perspective:**
- **Firestore:** Used for storing goals and tracking progress in real-time. Chosen for its scalability and real-time update capabilities, which are essential for a dynamic productivity app.
- **AI Integration (Genkit):** The AI generates personalized learning or action plans. Genkit was selected to streamline the interaction with Google's Gemini model for robust and maintainable AI-powered features.
- **React Context:** Provides centralized state management for goals across the app. Chosen over other state managers like Redux for being lightweight and simpler to implement at the current project stage.

### ✅ Feature: Tasks & Daily Tracking
**Industry / User Perspective:**
Users can create daily tasks linked to their main goals. The app organizes their workflow and tracks their consistency, showing how daily efforts contribute to achieving larger ambitions.

**Developer / Technical Perspective:**
- **Firestore Collections:** Tasks are stored in a dedicated top-level collection with a `userId` field to ensure data ownership and security. Tasks can be optionally linked to goals via a `goalId`.
- **React Hooks:** Used for managing local component state and handling real-time updates from Firestore, providing a responsive user experience.

### 📊 Feature: Reports & Statistics
**Industry / User Perspective:**
Users can view detailed progress reports, including completion rates, streaks, and weekly averages. These insights provide motivation and help them evaluate their productivity journey.

**Developer / Technical Perspective:**
- **Recharts:** Used for data visualization in the "Insights" dashboard. Chosen for its simplicity, good performance, and effective presentation of statistical data without unnecessary complexity.
- **Client-Side Aggregation:** Progress data is calculated on the client side from the data fetched from Firestore. This approach works well for the current scale and avoids the need for more complex backend data processing.

### 🤖 Feature: AI Assistance
**Industry / User Perspective:**
The AI acts as a smart companion that generates personalized study plans, suggests daily tasks, and provides motivational insights tailored to each user’s goals.

**Developer / Technical Perspective:**
- **Genkit & Google Gemini:** Integrated via Google's Gemini API for dynamic content generation and planning. Genkit provides a structured way to define AI flows, manage prompts, and handle I/O.
- **Firestore for Suggestions:** AI-generated suggestions are stored in Firestore, allowing for real-time updates and persistence across user sessions.

### 🔔 Feature: Notifications
**Industry / User Perspective:**
Notifications remind users of their tasks, habits, and deadlines, ensuring they stay on track and never miss important actions.

**Developer / Technical Perspective:**
- **Local Notifications (Browser API):** The initial implementation uses the browser's native `Notification` API integrated with a Service Worker. This allows the app to send reminders for tasks and habits even when the app tab isn't active, providing a quick and effective proof of concept.
- **Firebase Cloud Messaging (Next Phase):** The system is designed to be upgraded to FCM for true, reliable push notifications that work even when the app is completely closed. This will involve using the Firebase Messaging SDK on the frontend and Cloud Functions for backend logic, ensuring a scalable and production-ready solution.

## Current Limitations

- **AI Features Require Internet**: All features that use Genkit (e.g., AI task suggestions, goal breakdowns, reports) require an active internet connection. The app provides clear error messages when offline.
- **Emailing Reports is Disabled**: The functionality to email generated reports has been disabled as it requires a server-side backend, which is outside the scope of the current setup. Reports can still be generated and downloaded as PDFs.
- **Browser Notifications**: While the settings exist, the underlying system for triggering all types of browser-based notifications (e.g., for task deadlines) is still under development.

## Getting Started & Usage Tips

1.  **Set Your First Goal**: The best way to start is by visiting the **My Life Goal Assistant** page. Define a significant goal and let the AI break it down for you. This will automatically populate your plan with modules and suggested tasks.
2.  **Review AI Suggestions**: Use the **AI Task Suggester** on the "My Tasks" page to get immediate, actionable ideas for your day. Add the ones that make sense directly to your task list.
3.  **Build Your Routine**: Go to the **Habit Tracker** to define 2-3 key habits you want to build. Check them off daily to build consistency. Link them to a goal for extra motivation.
4.  **Use Quick Wins for Momentum**: Feeling stuck? Switch to the **Quick Wins** page to tackle small, low-priority tasks. It's a great way to feel productive and get back on track.
5.  **End Your Day with Reflection**: Use the **Journal** to write down your thoughts. If you're unsure what to write, use the AI-generated prompts. Then, head to the **Reports** page to generate your daily performance summary.
6.  **Customize Your Experience**: Visit **Settings** to toggle features on or off. If you find the app too busy, you can disable sections you don't use to create a simpler, more focused experience.
