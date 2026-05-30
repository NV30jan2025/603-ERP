"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Megaphone, Loader2, Send, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notifyRoles } from "@/app/actions/notifications";
import { ROLE_LABELS } from "@/types";

const broadcastFormSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
  type: z.enum(["info", "approval_notice", "overdue_task_alert"]),
  actionUrl: z.string().optional(),
});

type BroadcastFormData = z.infer<typeof broadcastFormSchema>;

interface BroadcastDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BroadcastDialog({ open, onOpenChange }: BroadcastDialogProps) {
  const [selectedRoles, setSelectedRoles] = useState<string[]>(Object.keys(ROLE_LABELS));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<BroadcastFormData>({
    resolver: zodResolver(broadcastFormSchema),
    defaultValues: {
      title: "",
      message: "",
      type: "info",
      actionUrl: "",
    },
  });

  const toggleRole = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleSelectAll = () => {
    if (selectedRoles.length === Object.keys(ROLE_LABELS).length) {
      setSelectedRoles([]);
    } else {
      setSelectedRoles(Object.keys(ROLE_LABELS));
    }
  };

  const onSubmit = async (data: BroadcastFormData) => {
    if (selectedRoles.length === 0) {
      toast.error("Please select at least one target role.");
      return;
    }

    setIsSubmitting(true);
    try {
      await notifyRoles(selectedRoles, {
        title: data.title,
        message: data.message,
        type: data.type,
        actionUrl: data.actionUrl || undefined,
        entityType: "system",
      });

      toast.success("Broadcast sent successfully to all targeted users!");
      reset();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to send broadcast");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] p-0 max-h-[90vh] overflow-y-auto border-0 glass-card shadow-2xl">
        <div className="bg-gradient-to-r from-red-600 to-amber-600 p-8 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Megaphone className="h-24 w-24" />
          </div>
          <DialogHeader className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Megaphone className="h-5 w-5 text-white" />
              </div>
              <span className="bg-white/10 text-white border border-white/20 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                Emergency Broadcast
              </span>
            </div>
            <DialogTitle className="text-3xl font-[1000] tracking-tighter">
              Global Transmission
            </DialogTitle>
            <DialogDescription className="text-white/70 font-medium leading-tight">
              Publish an immediate network-wide alert to target user roles.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6 bg-background/50 backdrop-blur-xl">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Broadcast Title</Label>
              <Input
                id="title"
                placeholder="e.g. Critical System Upgrade Tonight"
                className="h-12 rounded-xl bg-white/5 border-white/10 focus:border-red-500/30 focus:ring-red-500/20 transition-all font-bold"
                {...register("title")}
              />
              {errors.title && <p className="text-[10px] font-bold text-destructive px-1">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="message" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Broadcast Message</Label>
              <Textarea
                id="message"
                placeholder="Type the announcement details here..."
                className="min-h-[100px] rounded-xl bg-white/5 border-white/10 focus:border-red-500/30 focus:ring-red-500/20 transition-all font-bold"
                {...register("message")}
              />
              {errors.message && <p className="text-[10px] font-bold text-destructive px-1">{errors.message.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Transmission Priority</Label>
                <Select defaultValue="info" onValueChange={(v) => setValue("type", v as any)}>
                  <SelectTrigger className="h-12 rounded-xl bg-white/5 border-white/10 focus:ring-red-500/20 font-bold">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10">
                    <SelectItem value="info" className="font-bold text-xs py-3 cursor-pointer">Information</SelectItem>
                    <SelectItem value="overdue_task_alert" className="font-bold text-xs py-3 cursor-pointer text-amber-500">Alert / Warning</SelectItem>
                    <SelectItem value="approval_notice" className="font-bold text-xs py-3 cursor-pointer text-emerald-500">Notice / Success</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="actionUrl" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Target Action URL (Optional)</Label>
                <Input
                  id="actionUrl"
                  placeholder="e.g. /dashboard/tasks"
                  className="h-12 rounded-xl bg-white/5 border-white/10 focus:border-red-500/30 focus:ring-red-500/20 transition-all font-bold"
                  {...register("actionUrl")}
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between ml-1">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Target Recipient Groups</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={toggleSelectAll}
                  className="h-6 px-2 text-[9px] font-black uppercase tracking-widest hover:bg-white/5"
                >
                  {selectedRoles.length === Object.keys(ROLE_LABELS).length ? "Deselect All" : "Select All"}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 bg-white/5 border border-white/10 p-4 rounded-xl">
                {Object.entries(ROLE_LABELS).map(([value, label]) => {
                  const isSelected = selectedRoles.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => toggleRole(value)}
                      className="flex items-center gap-2 text-left p-2 rounded-lg hover:bg-white/5 transition-all text-xs font-bold"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-red-500" />
                      ) : (
                        <Square className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-12 px-6 rounded-xl font-bold uppercase text-[10px] tracking-widest hover:bg-white/5"
            >
              Discard
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-red-600 to-amber-600 text-white h-12 px-8 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-red-600/20 group border-t border-white/20 active:scale-95 transition-all"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  Initiate Broadcast
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
