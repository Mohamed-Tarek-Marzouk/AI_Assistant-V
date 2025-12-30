# 🚀 Focusly - Stay on Track, Every Day

![App Status](https://img.shields.io/badge/Status-Live-success)
![Framework](https://img.shields.io/badge/Framework-Next.js_14-black)
![AI](https://img.shields.io/badge/AI-Google_Gemini-blue)

Focusly is a modern, AI-powered personal dashboard designed to help you organize your life, manage tasks, and achieve long-term goals with clarity. It’s more than a to-do list; it’s an intelligent assistant that turns ambitions into actionable steps.

**🔗 [Live Demo: Experience Focusly Here](https://ai-tekam.vercel.app/)**

---

## 🌟 Key Features

### 🎯 Goal Management & AI Roadmap
Set long-term ambitions (e.g., "Learn English in 1 year") and let our AI break them down into manageable milestones and daily habits.
* **Tech:** Genkit + Google Gemini for plan generation; Firestore for real-time progress tracking.

### ✅ Smart Tasks & Kanban Board
Manage your daily workflow using a Kanban board, priority filters, and a **"Quick Wins"** mode to build instant momentum.
* **Tech:** React Context API for lightweight state management and Firestore for offline persistence.

### 🤖 AI Personal Assistant
Get personalized study plans, daily task suggestions, and motivational insights tailored to your specific focus area.
* **Tech:** Integrated via **Google Genkit** to manage structured AI flows and prompt I/O.

### 📊 Insights & Analytics
Visualize your productivity with interactive charts showing completion rates, streaks, and weekly averages.
* **Tech:** Data visualization powered by **Recharts**.

### 📓 Reflective Journaling
Foster self-awareness with a built-in journal featuring AI-powered prompts to help you track your personal growth journey.

---

## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | **Next.js 14** (App Router) |
| **Styling** | **Tailwind CSS** + **ShadCN UI** |
| **AI Engine** | **Google Gemini** (via Genkit) |
| **Backend/DB** | **Firebase Firestore** (with Offline Persistence) |
| **Auth** | **Firebase Auth** (Email/Pass & Google Sign-In) |
| **Forms** | **React Hook Form** + **Zod** Validation |
| **Icons** | **Lucide React** |

---

## ⚙️ Architecture & Design Decisions

* **Offline-First:** Core data is accessible without internet thanks to Firestore persistence. AI features provide clear feedback when a connection is required.
* **Client-Side Aggregation:** Statistics are calculated on the fly from Firestore data, ensuring a fast, serverless experience.
* **Scalable Notifications:** Currently using the **Browser Notification API** with Service Workers, architected for a future upgrade to **Firebase Cloud Messaging (FCM)**.

---

## 🚀 Getting Started

1.  **Set a Goal:** Visit the *My Life Goal Assistant* and let the AI build your first roadmap.
2.  **Get Suggestions:** Use the *AI Task Suggester* on the Tasks page for actionable daily ideas.
3.  **Build Consistency:** Track 2-3 key habits in the *Habit Tracker*.
4.  **Reflect:** End your day with a Journal entry and check your *Daily Performance Report*.

---

## 🚧 Current Limitations
* **AI Offline Mode:** AI-generated features (tasks, goal breakdowns) require an active internet connection.
* **Emailing:** Automated email reports are currently disabled (PDF download is available).
* **Notifications:** Browser-based deadline alerts are currently in active development.

---

## 📄 License
This project is open-source. Feel free to explore the code and adapt it for your own productivity needs.
