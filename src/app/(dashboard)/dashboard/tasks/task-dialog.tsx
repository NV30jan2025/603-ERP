"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Plus, ListTodo, Loader2, Sparkles, Mic, MicOff } from "lucide-react";
import { toast } from "sonner";
import { createTask, updateTask } from "@/app/actions/tasks";
import { getUsers } from "@/app/actions/users";
import { useSession } from "@/components/auth-provider";
import { getLocations } from "@/app/actions/locations";
import { type DbUser, type DbLocation, type DbTask } from "@/types";
import { hasPermission } from "@/lib/auth/permission-engine";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { parseRawTextForTask } from "@/lib/ai/client";
import { cn } from "@/lib/utils";

const taskSchema = z.z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  assigned_to: z.string().min(1, "Please assign to a team member"),
  location_id: z.string().optional(),
  assignment_role: z.string().optional(),
  assignment_location_id: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  status: z.enum(["pending", "awaiting_approval", "in_progress", "completed", "reviewed", "rejected", "cancelled"]).default("pending"),
  due_date: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

interface TaskDialogProps {
  task?: DbTask;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TaskDialog({ task, onSuccess, trigger, open: externalOpen, onOpenChange: setExternalOpen }: TaskDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = setExternalOpen !== undefined ? setExternalOpen : setInternalOpen;
  
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<DbUser[]>([]);
  const [locations, setLocations] = useState<DbLocation[]>([]);
  const { data: sessionData } = useSession();
  const currentUser = sessionData?.user;

  const [showAiAssist, setShowAiAssist] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [isParsing, setIsParsing] = useState(false);

  const {
    isListening,
    isSupported: isSpeechSupported,
    transcript,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onEnd: (finalTranscript) => {
      setAiInput((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
    }
  });

  const handleAiParse = async () => {
    if (!aiInput.trim()) return;
    setIsParsing(true);
    try {
      const result = await parseRawTextForTask(aiInput);
      if (result) {
        if (result.title) form.setValue("title", result.title, { shouldDirty: true, shouldValidate: true });
        if (result.description) form.setValue("description", result.description, { shouldDirty: true, shouldValidate: true });
        if (result.priority) form.setValue("priority", result.priority, { shouldDirty: true, shouldValidate: true });
        if (result.due_date) form.setValue("due_date", result.due_date, { shouldDirty: true, shouldValidate: true });
        
        if (result.assigned_to) {
          form.setValue("assigned_to", result.assigned_to, { shouldDirty: true, shouldValidate: true });
        }
        if (result.location_id) {
          form.setValue("location_id", result.location_id, { shouldDirty: true, shouldValidate: true });
        }
        if (result.assignment_role) {
          form.setValue("assignment_role", result.assignment_role, { shouldDirty: true, shouldValidate: true });
        }
        if (result.assignment_location_id) {
          form.setValue("assignment_location_id", result.assignment_location_id, { shouldDirty: true, shouldValidate: true });
        }

        toast.success("Task details parsed and auto-filled successfully!");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to parse task using AI: " + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const form = useForm<any>({
    resolver: zodResolver(taskSchema) as any,
    defaultValues: {
      title: task?.title || "",
      description: task?.description || "",
      assigned_to: task?.assigned_to || "",
      location_id: task?.location_id || "",
      assignment_role: "",
      assignment_location_id: task?.location_id || "",
      priority: task?.priority || "medium",
      status: task?.status || "pending",
      due_date: task?.due_date 
        ? new Date(task.due_date).toISOString().split("T")[0] 
        : new Date().toISOString().split("T")[0],
    },
  });

  // Load cached location for new tasks
  useEffect(() => {
    if (open && !task) {
      const savedLocation = localStorage.getItem("last_selected_location");
      if (savedLocation && !form.getValues("location_id")) {
        form.setValue("location_id", savedLocation);
        form.setValue("assignment_location_id", savedLocation);
      }
    }
  }, [open, task, form]);

  useEffect(() => {
    if (open) {
      const fetchData = async () => {
        try {
          const [usersData, locationsData] = await Promise.all([
            getUsers(),
            getLocations(),
          ]);
          setUsers(usersData);
          setLocations(locationsData);
          
          const isSelfTask = currentUser && hasPermission(currentUser.role, "tasks:self");
          if (!task && isSelfTask) {
            form.setValue("assigned_to", currentUser.id);
          }

          // Auto-fill location from cache if not editing
          if (!task) {
            const cachedLocationId = localStorage.getItem("last_selected_location");
            if (cachedLocationId && cachedLocationId !== "none" && locationsData.some(l => l.id === cachedLocationId)) {
              form.setValue("location_id", cachedLocationId);
            } else if (currentUser?.locationId) {
              form.setValue("location_id", currentUser.locationId);
            }
          }
        } catch (error) {
          console.error("Error fetching data:", error);
        }
      };
      fetchData();
    }
  }, [open, task, currentUser, form]);

  const onSubmit = async (values: any) => {
    setIsLoading(true);
    try {
      const normalizedValues = {
        ...values,
        location_id: (values.location_id === "none" || !values.location_id) ? undefined : values.location_id,
        assignment_role: (values.assignment_role === "none" || !values.assignment_role) ? undefined : values.assignment_role,
        assignment_location_id:
          (values.assignment_location_id === "none" || !values.assignment_location_id) ? undefined : values.assignment_location_id,
        assigned_to: !values.assigned_to ? undefined : values.assigned_to,
      };

      if (task) {
        await updateTask(task.id, normalizedValues as any);
        toast.success("Task updated successfully");
      } else {
        await createTask(normalizedValues as any);
        toast.success("Task created successfully");
        // Cache the location
        if (values.location_id && values.location_id !== "none") {
          localStorage.setItem("last_selected_location", values.location_id);
        }
      }
      setOpen(false);
      form.reset();
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="cursor-pointer">
            <Plus className="mr-2 h-4 w-4" />
            {task ? "Edit Task" : "Create Task"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "Edit Task" : "Create New Task"}</DialogTitle>
          <DialogDescription>
            {task
              ? "Update the details of the existing task."
              : "Assign a new task to a team member and set a priority."}
          </DialogDescription>
        </DialogHeader>

        {/* AI Assistant Section */}
        {!task && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-1.5 text-primary">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">AI Smart-Fill & Voice Assistant</h4>
                  <p className="text-[10px] text-muted-foreground">Type or speak, and AI will pre-populate the form</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10 px-2 cursor-pointer"
                onClick={() => setShowAiAssist(!showAiAssist)}
              >
                {showAiAssist ? "Hide" : "Open Assistant"}
              </Button>
            </div>
            
            {showAiAssist && (
              <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                <div className="relative">
                  <Textarea
                    placeholder="e.g., Fix the broken AC in Andheri hub by Friday, assign to Harsh"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    className="pr-12 text-xs min-h-[70px] bg-background/50 backdrop-blur-sm"
                  />
                  {isSpeechSupported && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "absolute right-2 bottom-2 h-8 w-8 rounded-full border cursor-pointer",
                        isListening 
                          ? "bg-rose-500 hover:bg-rose-600 text-white animate-pulse" 
                          : "hover:bg-accent text-muted-foreground"
                      )}
                      onClick={isListening ? stopListening : startListening}
                    >
                      <Mic className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                {transcript && (
                  <div className="text-[10px] text-muted-foreground bg-accent/30 p-2 rounded-md border border-dashed">
                    <strong>Voice Transcript:</strong> {transcript}
                  </div>
                )}
                
                <Button
                  type="button"
                  size="sm"
                  className="w-full text-xs font-semibold h-8 cursor-pointer"
                  disabled={isParsing || !aiInput.trim()}
                  onClick={handleAiParse}
                >
                  {isParsing ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Analyzing with AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      Auto-Fill Form
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <FormField
              control={form.control as any}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Task Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Fix internet in Cabin 4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control as any}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Provide more context about the task..." 
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control as any}
                name="assigned_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign To</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value} 
                      disabled={currentUser && !hasPermission(currentUser.role, "tasks:create")}
                    >
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select user" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users
                          .filter(u => {
                            if (!currentUser) return false;
                            // If user is employee, only show themselves
                            if (currentUser.role === 'employee') return u.id === currentUser.id;
                            // Otherwise show users they have permission to see/assign to
                            return hasPermission(currentUser.role, "tasks:create") || u.id === currentUser.id;
                          })
                          .map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name} {user.id === currentUser?.id ? "(Me)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control as any}
                name="location_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || "none"}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">General / No Location</SelectItem>
                        {locations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control as any}
                name="assignment_role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign by Role (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || "none"}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Optional role assignment" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="employee">Employee</SelectItem>
                        <SelectItem value="community_manager">Community Manager</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control as any}
                name="assignment_location_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign by Location (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || "none"}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Optional location assignment" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {locations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control as any}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control as any}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        {/* Hidden as per new workflow: <SelectItem value="awaiting_approval">Awaiting Approval</SelectItem> */}
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="reviewed">Reviewed</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control as any}
                name="due_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} className="cursor-pointer">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  task ? "Update Task" : "Create Task"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

