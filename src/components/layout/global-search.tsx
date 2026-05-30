"use client";

import * as React from "react";
import {
  Calculator,
  Calendar,
  CreditCard,
  Settings,
  Smile,
  User,
  Search,
  Users,
  LayoutDashboard,
  Building2,
  Briefcase,
  UserCheck,
  Package,
  ListTodo,
  CalendarCheck,
  CalendarDays,
  FileText,
  CheckCircle2,
  History,
  Shield,
  Rocket,
  Mail,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { searchUsers } from "@/app/actions/system";
import { useSession } from "@/components/auth-provider";
import { ROLE_PERMISSIONS, type Permission, type UserRole } from "@/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TaskDialog } from "@/app/(dashboard)/dashboard/tasks/task-dialog";
import { SubmitReportDialog } from "@/app/(dashboard)/dashboard/reports/submit-report-dialog";
import { UserDialog } from "@/app/(dashboard)/dashboard/users/user-dialog";
import { BroadcastDialog } from "@/components/dashboard/system/broadcast-dialog";

const ICONS: Record<string, any> = {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  UserCheck,
  Package,
  ListTodo,
  CalendarCheck,
  CalendarDays,
  FileText,
  CheckCircle2,
  History,
  Shield,
  Settings,
  Rocket,
  Mail,
};

const PAGES = [
  { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", group: "Navigation" },
  { title: "Users", href: "/dashboard/users", icon: "Users", group: "Navigation", permission: "users:read" },
  { title: "Locations", href: "/dashboard/locations", icon: "Building2", group: "Navigation", permission: "locations:create" },
  { title: "Tasks & Workflows", href: "/dashboard/tasks", icon: "ListTodo", group: "Operations", permission: "tasks:read" },
  { title: "Intelligence Reports", href: "/dashboard/reports", icon: "FileText", group: "Operations", permission: "reports:read" },
  { title: "Attendance", href: "/dashboard/attendance", icon: "CalendarCheck", group: "Operations", permission: "attendance:read" },
  { title: "Approvals", href: "/dashboard/approvals", icon: "CheckCircle2", group: "Operations", permission: "approvals:approve" },
  { title: "Audit Trail", href: "/dashboard/audit", icon: "History", group: "System", permission: "audit:read" },
  { title: "Global Settings", href: "/dashboard/settings", icon: "Settings", group: "System", permission: "settings:read" },
];

const QUICK_ACTIONS = [
  { 
    title: "Add Task", 
    description: "Assign a new task to a team member",
    icon: "ListTodo", 
    href: "/dashboard/tasks", 
    permission: "tasks:create",
    shortcut: "T"
  },
  { 
    title: "Onboard New Entity", 
    description: "Add a new user to the system",
    icon: "Rocket", 
    href: "/dashboard/users", 
    permission: "users:create",
    shortcut: "N"
  },
  { 
    title: "Broadcast Message", 
    description: "Send notification to all active users",
    icon: "Mail", 
    href: "/dashboard/notifications", 
    role: "main_admin",
    shortcut: "B"
  },
  { 
    title: "Generate Compliance Audit", 
    description: "Review system activity logs",
    icon: "Shield", 
    href: "/dashboard/audit", 
    permission: "audit:read",
    shortcut: "A"
  },
  { 
    title: "Submit Operations Intel", 
    description: "Create a new status report",
    icon: "FileText", 
    href: "/dashboard/reports", 
    permission: "reports:create",
    shortcut: "R"
  },
];


export function GlobalSearch() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [users, setUsers] = React.useState<any[]>([]);
  const [showTaskDialog, setShowTaskDialog] = React.useState(false);
  const [showReportDialog, setShowReportDialog] = React.useState(false);
  const [showUserDialog, setShowUserDialog] = React.useState(false);
  const [showBroadcastDialog, setShowBroadcastDialog] = React.useState(false);
  const navigate = useNavigate();
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const userPermissions: Permission[] = ROLE_PERMISSIONS[role] || [];

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  React.useEffect(() => {
    if (query.length < 2) {
      setUsers([]);
      return;
    }

    const timer = setTimeout(async () => {
      const results = await searchUsers(query);
      setUsers(results);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  const filteredPages = PAGES.filter(
    (page) =>
      (!page.permission || userPermissions.includes(page.permission as Permission)) &&
      (!(page as any).role || role === (page as any).role)
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground rounded-xl bg-white/5 border border-white/10 glass"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden lg:inline-flex">Search everything...</span>
        <span className="inline-flex lg:hidden">Search...</span>
        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 lg:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput 
          placeholder="Search for people, pages, or commands..." 
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[450px]">
          <CommandEmpty>No results found.</CommandEmpty>
          
          {users.length > 0 && (
            <CommandGroup heading="People">
              {users.map((user) => (
                <CommandItem
                  key={user.id}
                  onSelect={() => runCommand(() => navigate(`/dashboard/users?id=${user.id}`))}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm">{user.full_name}</span>
                    <span className="text-[10px] text-muted-foreground">{user.email}</span>
                  </div>
                  <Badge variant="outline" className="ml-auto text-[8px] font-black uppercase rounded-full">
                    {user.role}
                  </Badge>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          <CommandGroup heading="Intelligence Search">
            {filteredPages.map((page) => {
              const Icon = ICONS[page.icon] || LayoutDashboard;
              return (
                <CommandItem
                  key={page.href}
                  onSelect={() => runCommand(() => navigate(page.href))}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="h-9 w-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shadow-sm">
                    <Icon className="h-4.5 w-4.5 text-primary/80" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm tracking-tight">{page.title}</span>
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{page.group}</span>
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>

          <CommandGroup heading="Tactical Actions">
            {QUICK_ACTIONS.filter(action => 
              (!action.permission || userPermissions.includes(action.permission as Permission)) &&
              (!action.role || role === action.role)
            ).map((action) => {
              const Icon = ICONS[action.icon] || Rocket;
              return (
                <CommandItem
                  key={action.title}
                  onSelect={() => runCommand(() => {
                    if (action.title === "Onboard New Entity") {
                      setShowUserDialog(true);
                    } else if (action.title === "Broadcast Message") {
                      setShowBroadcastDialog(true);
                    } else if (action.title === "Submit Operations Intel") {
                      setShowReportDialog(true);
                    } else if (action.title === "Add Task") {
                      setShowTaskDialog(true);
                    } else {
                      navigate(action.href);
                    }
                  })}
                  className="flex items-center gap-4 py-4"
                >
                  <div className="h-10 w-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-inner">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col flex-1">
                    <span className="font-black text-sm tracking-tight">{action.title}</span>
                    <span className="text-xs text-muted-foreground/70 font-medium">{action.description}</span>
                  </div>
                  {action.shortcut && (
                    <CommandShortcut className="text-[10px] font-black bg-white/5 px-2 py-1 rounded border border-white/10 opacity-50">
                      {action.shortcut}
                    </CommandShortcut>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
          
          <CommandSeparator />
          
          <CommandGroup heading="Settings">
            <CommandItem
              onSelect={() => runCommand(() => navigate("/dashboard/settings"))}
              className="flex items-center gap-3 py-3"
            >
              <div className="h-8 w-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Settings className="h-4 w-4" />
              </div>
              <span className="font-semibold text-sm">Profile Settings</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <TaskDialog open={showTaskDialog} onOpenChange={setShowTaskDialog} onSuccess={() => {}} trigger={<span className="hidden" />} />
      <SubmitReportDialog open={showReportDialog} onOpenChange={setShowReportDialog} onSuccess={() => {}} trigger={<span className="hidden" />} />
      <UserDialog open={showUserDialog} onOpenChange={setShowUserDialog} onSuccess={() => {}} trigger={<span className="hidden" />} />
      <BroadcastDialog open={showBroadcastDialog} onOpenChange={setShowBroadcastDialog} />
    </>
  );
}
