"use client";

import { useLocation, Link } from "react-router-dom";
import { useSession } from "@/components/auth-provider";
import {
  Building2,
  Briefcase,
  CalendarCheck,
  FileText,
  LayoutDashboard,
  ListTodo,
  Settings,
  Shield,
  UserCheck,
  Users,
  ChevronRight,
  Package,
  CreditCard,
  CheckCircle2,
  CalendarDays,
  History,
  Activity,
  LogOut,
  MapPin,
  Fingerprint,
  PhoneCall,
  TrendingUp,
  Coins,
} from "lucide-react";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { type Permission, type UserRole, ROLE_LABELS } from "@/types";
import { usePermission } from "@/hooks/use-permission";

// Icon map for dynamic rendering
const ICONS: Record<string, React.ElementType> = {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  UserCheck,
  ListTodo,
  CalendarCheck,
  FileText,
  Shield,
  Settings,
  Package,
  CreditCard,
  CheckCircle2,
  CalendarDays,
  History,
  Fingerprint,
  PhoneCall,
  TrendingUp,
  Coins,
};

interface NavMenuItem {
  title: string;
  href: string;
  icon: string;
  permission?: Permission;
  role?: UserRole;
}

interface NavMenuGroup {
  title: string;
  items: NavMenuItem[];
}

const ALL_MENU_GROUPS: NavMenuGroup[] = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
      { title: "Attendance", href: "/dashboard/attendance", icon: "CalendarCheck", permission: "attendance:read" },
    ],
  },
  {
    title: "Management",
    items: [
      { title: "Users", href: "/dashboard/users", icon: "Users", permission: "users:read" },
      { title: "Locations", href: "/dashboard/locations", icon: "Building2", permission: "locations:create" },
      { title: "Clients", href: "/dashboard/clients", icon: "Briefcase", permission: "clients:read" },
      { title: "Employees", href: "/dashboard/employees", icon: "UserCheck", permission: "employees:read" },
      { title: "Assets", href: "/dashboard/assets", icon: "Package", permission: "assets:read" },
    ],
  },
  {
    title: "Operations",
    items: [
      { title: "Tasks", href: "/dashboard/tasks", icon: "ListTodo", permission: "tasks:read" },
      { title: "Leaves", href: "/dashboard/leaves", icon: "CalendarDays", permission: "leaves:read" },
      { title: "Invoices", href: "/dashboard/invoices", icon: "FileText", permission: "invoices:read" },
      { title: "Payments", href: "/dashboard/payments", icon: "CreditCard", permission: "payments:read" },
      { title: "Payroll", href: "/dashboard/payroll", icon: "Coins", permission: "payroll:read" },
      { title: "Performance", href: "/dashboard/performance", icon: "TrendingUp", permission: "performance:read" },
      { title: "Approvals", href: "/dashboard/approvals", icon: "CheckCircle2", permission: "approvals:approve" },
      { title: "Reports", href: "/dashboard/reports", icon: "FileText", permission: "reports:read" },
    ],
  },
  {
    title: "System",
    items: [
      { title: "YOCC", href: "/dashboard/yocc", icon: "PhoneCall", permission: "yocc:read" },
      { title: "Audit Logs", href: "/dashboard/audit", icon: "History", permission: "audit:read" },
      { title: "Settings", href: "/dashboard/settings", icon: "Settings", permission: "settings:read" },
    ],
  },
];

export function AppSidebar() {
  const { pathname } = useLocation();
  const { data: session } = useSession();
  const { can, role = "employee" } = usePermission();

  // Filter menu groups based on role
  const filteredGroups = ALL_MENU_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => 
          (!item.permission || can(item.permission as Permission)) &&
          (!item.role || role === item.role)
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Sidebar collapsible="icon" className="border-r-0 glass">
      <SidebarHeader className="p-4 group-data-[collapsible=icon]:p-2 flex group-data-[collapsible=icon]:justify-center">
        <Link to="/dashboard" className="flex items-center gap-3 group px-1 group-data-[collapsible=icon]:justify-center">
          <div className="h-9 w-9 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8 rounded-xl overflow-hidden bg-white p-1 shadow-lg shadow-primary/30 transition-all duration-500 group-hover:rotate-[360deg] group-hover:scale-110 flex items-center justify-center flex-shrink-0 aspect-square">
            <img src="/workved-logo.webp" alt="Workved Logo" className="h-full w-full object-contain" />
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-base font-extrabold text-sidebar-foreground tracking-tight leading-none">
              Workved ERP
            </span>
            <span className="text-[10px] text-primary/80 font-bold uppercase tracking-widest mt-1">
              Portal
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <Separator className="bg-sidebar-border/50 mx-4 w-auto" />

      <SidebarContent className="px-2 py-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-2">
        {filteredGroups.map((group) => (
          <SidebarGroup key={group.title} className="group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:py-1">
            <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 font-semibold px-3 mb-1">
              {group.title}
            </SidebarGroupLabel>
            <SidebarMenu className="group-data-[collapsible=icon]:items-center">
              {group.items.map((item) => {
                const Icon = ICONS[item.icon] || LayoutDashboard;
                const isActive =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                const menuItem = (
                  <SidebarMenuItem key={item.href} className="group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className="h-9 transition-all duration-200 hover:scale-105 active:scale-95 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:mx-auto"
                    >
                      <Link to={item.href} className="flex items-center w-full gap-2 group-data-[collapsible=icon]:justify-center">
                        <Icon className="h-4 w-4 flex-shrink-0" />
                        <span className="font-medium group-data-[collapsible=icon]:hidden">{item.title}</span>
                        {isActive && (
                          <ChevronRight className="ml-auto h-3.5 w-3.5 text-sidebar-primary opacity-70 group-data-[collapsible=icon]:hidden" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );

                if (item.permission) {
                  return (
                    <PermissionGate key={item.href} permission={item.permission as Permission}>
                      {menuItem}
                    </PermissionGate>
                  );
                }

                return menuItem;
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-4 group-data-[collapsible=icon]:p-2 flex group-data-[collapsible=icon]:justify-center">
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-primary/20 px-3 py-3 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:shadow-none shadow-lg shadow-black/5">
          <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
            <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20 transition-all duration-300 hover:scale-105">
              <span className="text-sm font-black">
                {session?.user?.name?.[0]?.toUpperCase() ?? "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                {session?.user?.name ?? "User"}
              </p>
              <Badge
                className="mt-1 text-[8px] h-4 px-2 bg-primary/10 text-primary dark:bg-primary dark:text-primary-foreground border-0 font-black uppercase tracking-widest"
              >
                {ROLE_LABELS[role] ?? role}
              </Badge>
            </div>
          </div>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
