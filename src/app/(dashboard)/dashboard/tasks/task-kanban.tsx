"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { MoveRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateTaskStatus } from "@/app/actions/tasks";
import { TaskDetailDrawer } from "./task-detail-drawer";
import type { TaskStatus } from "@/types";

interface TaskKanbanProps {
  tasks: Record<string, unknown>[];
  onRefresh: () => void;
}

const STATUS_COLUMNS = [
  { id: "pending", label: "Pending" },
  { id: "in_progress", label: "In Progress" },
  { id: "reviewed", label: "Reviewed" },
  { id: "completed", label: "Completed" },
  { id: "rejected", label: "Rejected" },
];

export function TaskKanban({ tasks, onRefresh }: TaskKanbanProps) {
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const base: Record<string, Record<string, unknown>[]> = {};
    for (const col of STATUS_COLUMNS) base[col.id] = [];
    for (const task of tasks) {
      const status = String(task.status ?? "pending");
      if (!base[status]) base[status] = [];
      base[status].push(task);
    }
    return base;
  }, [tasks]);

  const handleMoveTask = async (taskId: string, nextStatus: string) => {
    setUpdatingTaskId(taskId);
    try {
      await updateTaskStatus(taskId, nextStatus as TaskStatus);
      toast.success("Task status updated");
      onRefresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update task");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
      {STATUS_COLUMNS.map((column) => (
        <div key={column.id} className="rounded-xl border bg-card/40 p-3 space-y-3 min-h-[280px]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider">{column.label}</h3>
            <Badge variant="secondary" className="text-[10px]">
              {grouped[column.id]?.length ?? 0}
            </Badge>
          </div>

          <div className="space-y-3">
            {(grouped[column.id] ?? []).map((task) => {
              const taskId = String(task.id);
              const dueDate = task.due_date ? String(task.due_date) : null;
              return (
                <div key={taskId} className="rounded-lg border bg-background p-3 space-y-3">
                  <div>
                    <p className="text-sm font-semibold line-clamp-2">{String(task.title ?? "Untitled task")}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                      {String(task.description ?? "No description provided")}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {String(task.priority ?? "medium")}
                    </Badge>
                    {dueDate ? (
                      <span className="text-[10px] text-muted-foreground">{format(new Date(dueDate), "MMM d")}</span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">No deadline</span>
                    )}
                  </div>

                  <Select
                    value={String(task.status ?? "pending")}
                    onValueChange={(value) => {
                      if (value) handleMoveTask(taskId, value);
                    }}
                    disabled={updatingTaskId === taskId}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_COLUMNS.map((next) => (
                        <SelectItem key={next.id} value={next.id}>
                          {next.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <TaskDetailDrawer
                    taskId={taskId}
                    trigger={
                      <Button variant="ghost" size="sm" className="w-full h-8 text-xs">
                        Open details <MoveRight className="h-3.5 w-3.5 ml-1" />
                      </Button>
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

