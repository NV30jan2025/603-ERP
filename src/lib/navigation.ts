// ============================================
// Navigation Configuration - Role-based menus
// ============================================
import { type UserRole, type Permission, ROLE_PERMISSIONS } from "@/types";

export interface NavMenuItem {
  title: string;
  href: string;
  icon: string;
  permission?: Permission;
  badge?: string;
}

export interface NavMenuGroup {
  title: string;
  items: NavMenuItem[];
}

const ALL_MENU_GROUPS: NavMenuGroup[] = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
    ],
  },
  {
    title: "Management",
    items: [
      { title: "Users", href: "/dashboard/users", icon: "Users", permission: "users:read" },
      { title: "Locations", href: "/dashboard/locations", icon: "Building2", permission: "locations:read" },
      { title: "Clients", href: "/dashboard/clients", icon: "Briefcase", permission: "clients:read" },
      { title: "Employees", href: "/dashboard/employees", icon: "UserCheck", permission: "employees:read" },
    ],
  },
  {
    title: "Finance",
    items: [
      { title: "Payments", href: "/dashboard/payments", icon: "CreditCard", permission: "payments:view" },
      { title: "Invoices", href: "/dashboard/invoices", icon: "Receipt", permission: "invoices:view" },
    ],
  },
  {
    title: "HR & People",
    items: [
      { title: "Directory", href: "/dashboard/hr/directory", icon: "UserCog", permission: "hr:view" },
      { title: "Leave Management", href: "/dashboard/hr/leaves", icon: "CalendarOff", permission: "leaves:view" },
      { title: "HR Operations", href: "/dashboard/hr/operations", icon: "ClipboardList", permission: "hr:edit" },
    ],
  },
  {
    title: "Operations",
    items: [
      { title: "Tasks", href: "/dashboard/tasks", icon: "ListTodo", permission: "tasks:view" },
      { title: "Attendance", href: "/dashboard/attendance", icon: "CalendarCheck", permission: "attendance:read" },
    ],
  },
  {
    title: "Workflow",
    items: [
      { title: "Approvals", href: "/dashboard/workflow/approvals", icon: "CheckCircle2", permission: "approvals:view" },
    ],
  },
  {
    title: "Communications",
    items: [
      { title: "Announcements", href: "/dashboard/communications", icon: "Megaphone", permission: "communications:read" },
    ],
  },
  {
    title: "Performance",
    items: [
      { title: "Reviews & Goals", href: "/dashboard/performance", icon: "Award", permission: "performance:read" },
    ],
  },
  {
    title: "Enterprise",
    items: [
      { title: "Analytics Hub", href: "/dashboard/analytics", icon: "BarChart3", permission: "analytics:read" },
      { title: "Escalations", href: "/dashboard/escalations", icon: "AlertTriangle", permission: "escalations:read" },
    ],
  },
  {
    title: "AI Assistant",
    items: [
      { title: "Voice Assistant", href: "/dashboard/voice-assistant", icon: "Bot", permission: "voice_assistant:access" },
    ],
  },
  {
    title: "System",
    items: [
      { title: "Audit Logs", href: "/dashboard/audit", icon: "Shield", permission: "audit:read" },
      { title: "Security", href: "/dashboard/security", icon: "ShieldAlert", permission: "security:read" },
      { title: "Settings", href: "/dashboard/settings", icon: "Settings", permission: "settings:read" },
    ],
  },
];

/**
 * Get filtered navigation based on user role permissions
 */
export function getNavForRole(role: UserRole): NavMenuGroup[] {
  const userPermissions: Permission[] = ROLE_PERMISSIONS[role] || [];

  return ALL_MENU_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.permission || userPermissions.includes(item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);
}
