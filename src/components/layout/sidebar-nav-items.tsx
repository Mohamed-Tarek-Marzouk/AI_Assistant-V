
"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, ListChecks, Settings, Target, NotebookText, BookOpenText, 
  LayoutGrid, TrendingUp, BarChart3, Award, Lightbulb, Zap, ClipboardList 
} from "lucide-react";
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarGroupLabel, SidebarSeparator } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";
import { useUserSettings } from "@/contexts/user-settings-context"; 

export function SidebarNavItems() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { settings, isLoadingSettings } = useUserSettings();

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  if (isLoadingSettings) {
    return (
      <SidebarMenu>
        {[...Array(10)].map((_, i) => (
          <SidebarMenuItem key={i}>
             <div className="flex items-center gap-2 p-2">
                <div className="h-5 w-5 bg-muted rounded animate-pulse" />
                <div className="h-4 w-24 bg-muted rounded animate-pulse" />
             </div>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      {/* Dashboard */}
      <SidebarMenuItem>
        <Link href="/">
          <SidebarMenuButton
            isActive={isActive("/")}
            className={cn(isActive("/") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
            tooltip={t("dashboard", "Dashboard")}
          >
            <span className="flex items-center gap-2"> 
              <LayoutDashboard className="h-5 w-5" />
              <span>{t("dashboard", "Dashboard")}</span>
            </span>
          </SidebarMenuButton>
        </Link>
      </SidebarMenuItem>

      <SidebarSeparator className="my-1"/>

      {/* --- Productivity Group --- */}
      <SidebarGroupLabel>{t('sidebarGroup_productivity', 'Productivity')}</SidebarGroupLabel>

      {settings?.enableTaskFeatures !== false && (
        <SidebarMenuItem>
          <Link href="/tasks">
            <SidebarMenuButton
              isActive={isActive("/tasks")}
              className={cn(isActive("/tasks") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
              tooltip={t("tasks", "Tasks")}
            >
              <span className="flex items-center gap-2"> 
                <ListChecks className="h-5 w-5" />
                <span>{t("tasks", "Tasks")}</span>
              </span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      )}

      {settings?.enableTaskFeatures !== false && (
        <SidebarMenuItem>
          <Link href="/kanban">
            <SidebarMenuButton
              isActive={isActive("/kanban")}
              className={cn(isActive("/kanban") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
              tooltip={t("kanbanBoardTitle", "Kanban Board")}
            >
              <span className="flex items-center gap-2"> 
                <LayoutGrid className="h-5 w-5" />
                <span>{t("kanbanBoardTitle", "Kanban Board")}</span>
              </span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      )}

      {settings?.enableQuickWinsMode !== false && (
        <SidebarMenuItem>
          <Link href="/quick-wins">
            <SidebarMenuButton
              isActive={isActive("/quick-wins")}
              className={cn(isActive("/quick-wins") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
              tooltip={t("quickWins", "Quick Wins")}
            >
              <span className="flex items-center gap-2"> 
                <Zap className="h-5 w-5" />
                <span>{t("quickWins", "Quick Wins")}</span>
              </span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      )}
      
      <SidebarSeparator className="my-1"/>

      {/* --- Planning Group --- */}
      <SidebarGroupLabel>{t('sidebarGroup_planning', 'Planning')}</SidebarGroupLabel>

      {settings?.enableGoalFeatures !== false && (
         <SidebarMenuItem>
            <Link href="/goals">
              <SidebarMenuButton
                isActive={isActive("/goals")}
                className={cn(isActive("/goals") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("goals", "Goals")}
              >
                <span className="flex items-center gap-2"> 
                  <Target className="h-5 w-5" />
                  <span>{t("goals", "Goals")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}
      
      {settings?.enableHabits !== false && (
         <SidebarMenuItem>
            <Link href="/habits">
              <SidebarMenuButton
                isActive={isActive("/habits")}
                className={cn(isActive("/habits") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("habitTrackerTitle", "Habit Tracker")}
              >
                <span className="flex items-center gap-2"> 
                  <TrendingUp className="h-5 w-5" />
                  <span>{t("habitTrackerTitle", "Habit Tracker")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}

      {settings?.enableJournaling !== false && (
         <SidebarMenuItem>
            <Link href="/journal">
              <SidebarMenuButton
                isActive={isActive("/journal")}
                className={cn(isActive("/journal") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("journal", "Journal")}
              >
                <span className="flex items-center gap-2"> 
                  <BookOpenText className="h-5 w-5" />
                  <span>{t("journal", "Journal")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}

      {settings?.enableNotes !== false && (
         <SidebarMenuItem>
            <Link href="/notes">
              <SidebarMenuButton
                isActive={isActive("/notes")}
                className={cn(isActive("/notes") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("notes", "Notes")}
              >
                <span className="flex items-center gap-2"> 
                  <NotebookText className="h-5 w-5" />
                  <span>{t("notes", "Notes")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}

      <SidebarSeparator className="my-1"/>

      {/* --- Analysis & Growth --- */}
      <SidebarGroupLabel>{t('sidebarGroup_analysis', 'Analysis & Growth')}</SidebarGroupLabel>
      
      {settings?.enableReports !== false && (
         <SidebarMenuItem>
            <Link href="/reports">
              <SidebarMenuButton
                isActive={isActive("/reports")}
                className={cn(isActive("/reports") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("reports", "Reports")}
              >
                <span className="flex items-center gap-2"> 
                  <ClipboardList className="h-5 w-5" />
                  <span>{t("reports", "Reports")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}

      {settings?.enableInsights !== false && (
         <SidebarMenuItem>
            <Link href="/insights">
              <SidebarMenuButton
                isActive={isActive("/insights")}
                className={cn(isActive("/insights") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("insights", "Insights")}
              >
                <span className="flex items-center gap-2"> 
                  <BarChart3 className="h-5 w-5" />
                  <span>{t("insights", "Insights")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}
      
      <SidebarMenuItem>
        <Link href="/achievements">
          <SidebarMenuButton
            isActive={isActive("/achievements")}
            className={cn(isActive("/achievements") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
            tooltip={t("achievementsPageTitle", "Achievements")}
          >
            <span className="flex items-center gap-2"> 
              <Award className="h-5 w-5" />
              <span>{t("achievementsPageTitle", "Achievements")}</span>
            </span>
          </SidebarMenuButton>
        </Link>
      </SidebarMenuItem>
      
      {settings?.enableInspirationMode !== false && (
         <SidebarMenuItem>
            <Link href="/inspiration">
              <SidebarMenuButton
                isActive={isActive("/inspiration")}
                className={cn(isActive("/inspiration") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
                tooltip={t("inspirationPageTitle", "Inspiration")}
              >
                <span className="flex items-center gap-2"> 
                  <Lightbulb className="h-5 w-5" />
                  <span>{t("inspirationPageTitle", "Inspiration")}</span>
                </span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
      )}
      
      <SidebarSeparator className="my-1" />

      {/* Settings */}
      <SidebarMenuItem>
        <Link href="/settings">
          <SidebarMenuButton
            isActive={isActive("/settings")}
            className={cn(isActive("/settings") && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90")}
            tooltip={t("settings", "Settings")}
          >
            <span className="flex items-center gap-2"> 
              <Settings className="h-5 w-5" />
              <span>{t("settings", "Settings")}</span>
            </span>
          </SidebarMenuButton>
        </Link>
      </SidebarMenuItem>

    </SidebarMenu>
  );
}
