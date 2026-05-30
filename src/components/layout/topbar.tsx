"use client";

import { useSession } from "@/components/auth-provider";
import { useLocation } from "react-router-dom";
import {
  ChevronRight,
  LogOut,
  Moon,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { ROLE_LABELS, type UserRole } from "@/types";
import { useState, useEffect } from "react";
import { NotificationCenter } from "@/components/layout/notification-center";
import { GlobalSearch } from "@/components/layout/global-search";
import { deleteSession } from "@/lib/auth/session";

// Route to breadcrumb title mapping
function getPageTitle(pathname: string): string[] {
  const segments = pathname
    .replace("/dashboard", "")
    .split("/")
    .filter(Boolean);

  if (segments.length === 0) return ["Dashboard"];

  return segments.map(
    (s) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ")
  );
}

export function Topbar() {
  const { data: session } = useSession();
  const { pathname } = useLocation();
  const breadcrumbs = getPageTitle(pathname);
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    if (stored === "dark") {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  };

  const handleSignOut = async () => {
    await deleteSession();
    window.location.href = "/login";
  };

  const initials =
    session?.user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "U";

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/60 backdrop-blur-xl px-6 glass">
      {/* Left side: Trigger + Breadcrumbs */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <SidebarTrigger className="-ml-2 h-9 w-9 rounded-xl hover:bg-primary/10 transition-colors" />
        <Separator orientation="vertical" className="h-6 opacity-30" />

        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-sm min-w-0 truncate">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30" />
              )}
              <span
                className={
                  i === breadcrumbs.length - 1
                    ? "font-bold text-foreground tracking-tight truncate"
                    : "text-muted-foreground/60 font-medium hover:text-foreground transition-colors cursor-pointer"
                }
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>
      </div>

      {/* Center: Global Search */}
      <div className="hidden md:flex flex-initial justify-center px-4">
        <GlobalSearch />
      </div>

      {/* Right side: Actions */}
      <div className="flex items-center gap-2 flex-1 justify-end">
        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl cursor-pointer hover:bg-primary/10 transition-all active:scale-95"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {isDark ? (
            <Sun className="h-4.5 w-4.5 text-amber-400" />
          ) : (
            <Moon className="h-4.5 w-4.5 text-primary" />
          )}
        </Button>

        <NotificationCenter />

        <Separator orientation="vertical" className="h-6 mx-1 opacity-30" />

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-10 gap-3 pl-1.5 pr-3 rounded-xl cursor-pointer hover:bg-primary/10 transition-all active:scale-95 group"
            >
              <Avatar className="h-7 w-7 border-2 border-primary/20 transition-transform group-hover:scale-105">
                <AvatarFallback className="text-[10px] font-bold primary-gradient text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-bold hidden sm:inline-block max-w-[120px] truncate tracking-tight">
                {session?.user?.name ?? "User"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 p-2 glass-card premium-border mt-2 animate-in fade-in zoom-in-95 duration-200">
            <DropdownMenuLabel className="font-normal p-3">
              <div className="flex flex-col space-y-2">
                <p className="text-sm font-bold tracking-tight">
                  {session?.user?.name ?? "User"}
                </p>
                <p className="text-xs text-muted-foreground/80 font-medium">
                  {session?.user?.email ?? ""}
                </p>
                <Badge
                  variant="secondary"
                  className="w-fit text-[9px] h-5 px-2 bg-primary/10 text-primary border-0 font-bold uppercase tracking-wider"
                >
                  {ROLE_LABELS[role]}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="opacity-50" />
            <DropdownMenuItem className="cursor-pointer rounded-lg font-medium gap-2 py-2.5 focus:bg-primary/10 transition-colors">
              <User className="h-4 w-4 text-primary" />
              Profile Settings
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer rounded-lg font-medium gap-2 py-2.5 focus:bg-primary/10 transition-colors">
              <Settings className="h-4 w-4 text-primary" />
              Preferences
            </DropdownMenuItem>
            <DropdownMenuSeparator className="opacity-50" />
            <DropdownMenuItem
              className="cursor-pointer rounded-lg font-bold gap-2 py-2.5 text-destructive focus:bg-destructive/10 focus:text-destructive transition-colors"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
