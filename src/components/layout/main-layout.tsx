
"use client"

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
  SidebarRail
} from "@/components/ui/sidebar";
import { Logo } from "@/components/icons/logo";
import { SidebarNavItems } from "./sidebar-nav-items";
import { ThemeToggleButton } from "@/components/theme-toggle-button";
import { LanguageToggleButton } from "@/components/language/language-toggle-button";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { useLayout } from "@/contexts/layout-context"; // New
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils";
import { InteractiveAssistant } from "../assistant/interactive-assistant";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const { currentUser, isLoading: authLoading, signOut } = useAuth();
  const { isDistractionFree } = useLayout(); // New
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      if (!pathname.startsWith('/auth')) {
        router.push("/auth/login");
      }
    }
  }, [authLoading, currentUser, router, pathname]);

  if (authLoading || (!currentUser && !pathname.startsWith('/auth'))) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Logo />
          <Skeleton className="h-8 w-48" />
          <p>Loading application...</p>
        </div>
      </div>
    );
  }
  
  const getInitials = (email?: string | null) => {
    if (!email) return "U";
    return email.substring(0, 2).toUpperCase();
  };

  return (
    <SidebarProvider defaultOpen={true} collapsible="icon">
      {!isDistractionFree && (
        <>
          <Sidebar variant="sidebar" collapsible="icon" className="border-r">
            <SidebarHeader className="p-4 flex items-center justify-between">
              <Logo />
              <div className="md:hidden">
                <SidebarTrigger />
              </div>
            </SidebarHeader>
            <SidebarContent className="p-2">
              <SidebarNavItems />
            </SidebarContent>
            <Separator className="my-2" />
            <SidebarFooter className="p-2 mt-auto">
              <div className="flex items-center justify-between group-data-[collapsible=icon]:justify-center">
                <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
                  <ThemeToggleButton />
                  <LanguageToggleButton />
                </div>
                
                {currentUser && (
                  <div className="group-data-[collapsible=icon]:hidden">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>{getInitials(currentUser.email)}</AvatarFallback>
                            </Avatar>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end" forceMount>
                          <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                              <p className="text-sm font-medium leading-none">
                                {currentUser.displayName || t('myAccount', 'My Account')}
                              </p>
                              <p className="text-xs leading-none text-muted-foreground">
                                {currentUser.email}
                              </p>
                            </div>
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={signOut}>
                            <LogOut className="me-2 h-4 w-4" />
                            <span>{t('logOut', 'Log out')}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                  </div>
                )}
                {currentUser && (
                  <Button variant="ghost" size="icon" onClick={signOut} className="hidden group-data-[collapsible=icon]:flex" aria-label={t('logOut', 'Log out')}>
                      <LogOut className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </SidebarFooter>
          </Sidebar>
          <SidebarRail />
        </>
      )}
      <SidebarInset>
        {!isDistractionFree && (
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-6 backdrop-blur-sm md:hidden">
            <SidebarTrigger />
            <Logo />
          </header>
        )}
        <main className={cn(
          "flex-1", 
          isDistractionFree ? "h-screen w-screen p-0" : "p-4 md:p-6 lg:p-8"
        )}>
          {children}
        </main>
      </SidebarInset>
      <InteractiveAssistant />
    </SidebarProvider>
  );
}
