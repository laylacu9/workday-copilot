import { Link, useLocation } from "@tanstack/react-router";
import {
  CalendarClock,
  LayoutDashboard,
  Mail,
  NotebookPen,
  Settings,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";

import { AiDisclaimer } from "@/components/app/ai-disclaimer";
import { ConnectionBadge } from "@/components/app/connection-badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

const TOOLS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/email", label: "Email Generator", icon: Mail },
  { to: "/meetings", label: "Meeting Summarizer", icon: NotebookPen },
  { to: "/planner", label: "Task Planner", icon: CalendarClock },
] as const;

function NavItems() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <>
      <SidebarGroup>
        <SidebarGroupLabel>Workspace</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {TOOLS.map((item) => (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.to}
                  tooltip={item.label}
                  className="h-10 rounded-xl transition-colors data-[active=true]:bg-sidebar-accent data-[active=true]:text-primary"
                >
                  <Link to={item.to} onClick={() => setOpenMobile(false)}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarGroup className="mt-auto">
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings"}
                tooltip="AI Settings"
                className="h-10 rounded-xl data-[active=true]:bg-sidebar-accent data-[active=true]:text-primary"
              >
                <Link to="/settings" onClick={() => setOpenMobile(false)}>
                  <Settings />
                  <span>AI Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-3">
          <Link to="/" className="flex items-center gap-3 overflow-hidden rounded-xl p-1">
            <span className="bg-brand-gradient flex size-8 shrink-0 items-center justify-center rounded-lg text-primary-foreground shadow-glow group-data-[collapsible=icon]:size-6">
              <Sparkles className="size-4" />
            </span>
            <span className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
              <span className="block truncate font-display text-sm font-semibold">
                AI Workplace
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                Productivity Assistant
              </span>
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <NavItems />
        </SidebarContent>
        <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Runs entirely in your browser. Nothing is stored on a server.
          </p>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md">
          <SidebarTrigger className="size-9 rounded-lg" aria-label="Toggle sidebar" />
          <span className="min-w-0 flex-1 truncate font-display text-sm font-medium text-muted-foreground">
            AI Workplace Productivity Assistant
          </span>
          <ConnectionBadge />
        </header>
        <div className="bg-page-glow flex-1">
          <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
          <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
            <AiDisclaimer />
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
