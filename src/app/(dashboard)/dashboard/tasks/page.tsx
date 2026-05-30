"use client";

import { useEffect, useState, useCallback } from "react";
import { ListTodo, Plus, CheckCircle2, Clock, AlertCircle, Filter, Search, Download, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { DataTable } from "@/components/shared/data-table";
import { getTasks } from "@/app/actions/tasks";
import { getColumns } from "./columns";
import { TaskDialog } from "./task-dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskKanban } from "./task-kanban";
import { TaskDetailDrawer } from "./task-detail-drawer";
import { supabase } from "@/lib/supabase/client";

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState("table");
  const [editingTask, setEditingTask] = useState<any>(null);
  const [viewingTask, setViewingTask] = useState<any>(null);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getTasks();
      setTasks(data || []);
    } catch (error) {
      toast.error("Failed to fetch tasks");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();

    const channel = supabase
      .channel("tasks-dashboard-all")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
        },
        () => {
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTasks]);

  const columns = getColumns(
    fetchTasks,
    (task) => setEditingTask(task),
    (task) => setViewingTask(task)
  );

  // Calculate task stats
  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === "pending").length,
    inProgress: tasks.filter(t => t.status === "in_progress").length,
    completed: tasks.filter(t => t.status === "completed").length,
    reviewed: tasks.filter(t => t.status === "reviewed").length,
    rejected: tasks.filter(t => t.status === "rejected").length,
    overdue: tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && t.status !== "completed").length,
  };

  return (
    <PermissionGate permission="tasks:read" fallback={<AccessDenied />}>
      <div className="space-y-8 max-w-[1600px] mx-auto pb-10 px-4 sm:px-6">
        {/* Modern Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                Operations Tracking
              </Badge>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-gradient sm:text-5xl">
              Task Management
            </h1>
            <p className="text-muted-foreground/80 text-lg font-medium max-w-2xl leading-relaxed">
              Orchestrate your workflow, assign priorities, and track real-time progress across all hubs.
            </p>
          </div>
          
          <div className="flex items-center gap-3 shrink-0">
            <PermissionGate permission="tasks:create">
              <TaskDialog 
                onSuccess={fetchTasks} 
                trigger={
                  <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 border-t border-white/20 active:scale-95 transition-all">
                    <Plus className="h-5 w-5" />
                    New Task
                  </Button>
                }
              />
            </PermissionGate>
          </div>
        </div>

        {/* Task Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <ListTodo className="h-24 w-24 text-primary" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Total Backlog</p>
              <h3 className="text-4xl font-black tracking-tighter text-gradient">{stats.total}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">All assigned tickets</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-primary group-hover:text-white transition-all duration-500">
              <ListTodo className="h-7 w-7 text-primary group-hover:text-white" />
            </div>
          </div>
          
          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Clock className="h-24 w-24 text-slate-500" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Backlog</p>
              <h3 className="text-4xl font-black tracking-tighter text-slate-500">{stats.pending}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Upcoming requirements</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-slate-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-slate-500 group-hover:text-white transition-all duration-500">
              <Clock className="h-7 w-7 text-slate-500 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Clock className="h-24 w-24 text-indigo-500" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Active Sprints</p>
              <h3 className="text-4xl font-black tracking-tighter text-indigo-600">{stats.inProgress}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">In active development</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500">
              <Clock className="h-7 w-7 text-indigo-600 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <CheckCircle2 className="h-24 w-24 text-emerald-500" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Closed Tickets</p>
              <h3 className="text-4xl font-black tracking-tighter text-emerald-600">{stats.completed}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Successfully completed</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 group-hover:text-white" />
            </div>
          </div>
        </div>

        {/* Task Table Section */}
        <Card className="glass-card premium-border overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-400">
          <CardHeader className="p-8 border-b border-white/5 bg-white/5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <CardTitle className="text-xl font-black uppercase tracking-tight">Activity Log</CardTitle>
                <CardDescription className="text-sm font-medium text-muted-foreground/60">
                  Track and manage individual task assignments
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Tabs value={activeView} onValueChange={setActiveView}>
                  <TabsList className="h-9">
                    <TabsTrigger value="table" className="text-xs">Table</TabsTrigger>
                    <TabsTrigger value="kanban" className="text-xs">Kanban</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {tasks.length === 0 && !isLoading ? (
              <div className="p-20">
                <EmptyState
                  icon={ListTodo}
                  title="No tasks found"
                  description="Create your first task and assign it to team members. Tasks can be prioritized and tracked."
                  action={
                    <PermissionGate permission="tasks:create">
                      <TaskDialog onSuccess={fetchTasks} />
                    </PermissionGate>
                  }
                />
              </div>
            ) : (
              <Tabs value={activeView} onValueChange={setActiveView} className="p-4 sm:p-6">
                <TabsContent value="table" className="m-0">
                  <DataTable
                    columns={columns}
                    data={tasks}
                    isLoading={isLoading}
                  />
                </TabsContent>
                <TabsContent value="kanban" className="m-0">
                  <TaskKanban tasks={tasks} onRefresh={fetchTasks} />
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>

        {/* Action Dialogs */}
        {editingTask && (
          <TaskDialog
            task={editingTask}
            open={!!editingTask}
            onOpenChange={(open) => !open && setEditingTask(null)}
            onSuccess={() => {
              setEditingTask(null);
              fetchTasks();
            }}
          />
        )}

        {viewingTask && (
          <TaskDetailDrawer
            taskId={viewingTask.id}
            open={!!viewingTask}
            onOpenChange={(open) => !open && setViewingTask(null)}
          />
        )}
      </div>
    </PermissionGate>
  );
}
