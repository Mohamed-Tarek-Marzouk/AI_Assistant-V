
import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from "@/components/ui/toaster";
import { LanguageProvider } from '@/contexts/language-context';
import { AuthProvider } from '@/contexts/auth-context';
import { UserSettingsProvider } from '@/contexts/user-settings-context';
import { TaskProvider } from '@/contexts/task-context';
import { GoalProvider } from '@/contexts/goal-context';
import { NotesProvider } from '@/contexts/notes-context';
import { JournalProvider } from '@/contexts/journal-context';
import { HabitProvider } from '@/contexts/habit-context';
import { AchievementProvider } from '@/contexts/achievement-context';
import { LayoutProvider } from '@/contexts/layout-context'; 
import { HtmlDirectionSetter } from '@/components/layout/html-direction-setter';
import { OnlineStatusIndicator } from '@/components/common/OnlineStatusIndicator';
import { BrowserNotificationManager } from '@/components/notifications/BrowserNotificationManager';

export const metadata: Metadata = {
  title: 'Focusly',
  description: 'Focusly: Stay on track, every day. خليك على الطريق، كل يوم',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;500;700&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet" />
        <meta name="theme-color" content="#6495ED" /> 
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <AuthProvider>
              <UserSettingsProvider>
                <LayoutProvider> 
                  <GoalProvider>
                    <TaskProvider>
                      <NotesProvider>
                        <JournalProvider>
                          <HabitProvider>
                            <AchievementProvider>
                                <HtmlDirectionSetter />
                                <OnlineStatusIndicator />
                                <BrowserNotificationManager />
                                {children}
                                <Toaster />
                            </AchievementProvider>
                          </HabitProvider>
                        </JournalProvider>
                      </NotesProvider>
                    </TaskProvider>
                  </GoalProvider>
                </LayoutProvider>
              </UserSettingsProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
