// ============================================
// StatusBadge — Universal status display
// ============================================

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

type StatusVariant = "default" | "success" | "warning" | "destructive" | "info" | "muted";

const STATUS_MAP: Record<string, { variant: StatusVariant; label?: string }> = {
  // Payment statuses
  pending: { variant: "warning" },
  verified: { variant: "success" },
  rejected: { variant: "destructive" },
  overdue: { variant: "destructive" },
  // Invoice statuses
  draft: { variant: "muted" },
  sent: { variant: "info" },
  paid: { variant: "success" },
  cancelled: { variant: "muted" },
  void: { variant: "muted" },
  // Approval statuses
  in_review: { variant: "info", label: "In Review" },
  approved: { variant: "success" },
  escalated: { variant: "warning" },
  // Employee statuses
  onboarding: { variant: "info" },
  active: { variant: "success" },
  on_leave: { variant: "warning", label: "On Leave" },
  suspended: { variant: "destructive" },
  offboarding: { variant: "warning" },
  terminated: { variant: "destructive" },
  resigned: { variant: "muted" },
  // Leave statuses
  hr_approved: { variant: "info", label: "HR Approved" },
  manager_approved: { variant: "info", label: "Manager Approved" },
  // Attendance statuses
  present: { variant: "success" },
  late: { variant: "warning" },
  half_day: { variant: "info", label: "Half Day" },
  absent: { variant: "destructive" },
  leave: { variant: "muted" },
  // Task statuses
  in_progress: { variant: "info", label: "In Progress" },
  completed: { variant: "success" },
  reviewed: { variant: "success" },
  // Warning types
  verbal: { variant: "warning" },
  written: { variant: "warning" },
  final: { variant: "destructive" },
  pip: { variant: "destructive", label: "PIP" },
  // Severity
  low: { variant: "info" },
  medium: { variant: "warning" },
  high: { variant: "destructive" },
  critical: { variant: "destructive" },
};

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  default: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  destructive: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-800",
  info: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  muted: "bg-zinc-50 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
  /** Optional override for the displayed label */
  label?: string;
  /** Show a dot indicator */
  dot?: boolean;
}

export function StatusBadge({ status, className, label, dot = false }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { variant: "default" as StatusVariant };
  const displayLabel = label ?? config.label ?? status.replace(/_/g, " ");
  const variantClasses = VARIANT_CLASSES[config.variant];

  return (
    <Badge
      variant="outline"
      className={cn(
        "capitalize font-medium text-xs px-2.5 py-0.5 gap-1.5",
        variantClasses,
        className
      )}
    >
      {dot && (
        <span
          className={cn("size-1.5 rounded-full", {
            "bg-emerald-500": config.variant === "success",
            "bg-amber-500": config.variant === "warning",
            "bg-red-500": config.variant === "destructive",
            "bg-blue-500": config.variant === "info",
            "bg-zinc-400": config.variant === "muted" || config.variant === "default",
          })}
        />
      )}
      {displayLabel}
    </Badge>
  );
}
