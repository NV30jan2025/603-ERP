"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus, 
  Building2, 
  MapPin, 
  Calendar, 
  User, 
  Zap, 
  FileText, 
  X, 
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Building
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient, updateClient } from "@/app/actions/clients";
import { getUsers } from "@/app/actions/users";
import { getLocations } from "@/app/actions/locations";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DbUser, DbLocation } from "@/types";

const clientSchema = z.object({
  user_id: z.string().min(1, "Please select a user"),
  company_name: z.string().min(2, "Company name is required"),
  location_id: z.string().min(1, "Please select a location"),
  plan_type: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  notes: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientDialogProps {
  client?: any;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

export function ClientDialog({ client, onSuccess, trigger }: ClientDialogProps) {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<DbUser[]>([]);
  const [locations, setLocations] = useState<DbLocation[]>([]);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      user_id: "",
      company_name: "",
      location_id: "",
      plan_type: "Hot Desk",
      start_date: "",
      end_date: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      const fetchData = async () => {
        try {
          const [usersData, locationsData] = await Promise.all([
            getUsers(),
            getLocations(),
          ]);
          setUsers(usersData.filter(u => u.role === "client"));
          setLocations(locationsData);
        } catch (error) {
          console.error("Error fetching data:", error);
        }
      };
      fetchData();

      if (client) {
        form.reset({
          user_id: client.user_id || "",
          company_name: client.company_name || "",
          location_id: client.location_id || "",
          plan_type: client.plan_type || "Hot Desk",
          start_date: client.start_date ? new Date(client.start_date).toISOString().split("T")[0] : "",
          end_date: client.end_date ? new Date(client.end_date).toISOString().split("T")[0] : "",
          notes: client.notes || "",
        });
      }
    }
  }, [open, client, form]);

  const onSubmit = async (values: ClientFormValues) => {
    try {
      if (client) {
        await updateClient(client.id, values);
        toast.success("Client account profile synchronized");
      } else {
        await createClient(values);
        toast.success("New corporate entity registered");
      }
      setOpen(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Protocol error: Failed to sync data");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 active:scale-95 transition-all">
            <Plus className="h-5 w-5" />
            Register Corporate Entity
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[750px] p-0 overflow-hidden glass-card premium-border border-none shadow-2xl">
        <div className="relative h-28 bg-primary flex items-center px-10 overflow-hidden">
          <div className="absolute inset-0 primary-gradient opacity-90" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_-20%,rgba(255,255,255,0.2),transparent)]" />
          <div className="relative z-10 flex items-center gap-6">
            <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-xl">
              <Building2 className="h-8 w-8 text-white" />
            </div>
            <div className="space-y-0.5">
              <DialogTitle className="text-3xl font-black text-white uppercase tracking-tight">
                {client ? "Update Account" : "Add Client Entity"}
              </DialogTitle>
              <DialogDescription className="text-white/70 font-medium text-lg">
                Corporate Membership & Account Protocol
              </DialogDescription>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setOpen(false)}
            className="absolute right-6 top-6 text-white/50 hover:text-white hover:bg-white/10 rounded-xl"
          >
            <X className="h-6 w-6" />
          </Button>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* Organizational Foundation */}
          <div className="space-y-8">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <Building className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Organizational Foundation</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Assigned Account Holder</Label>
                <div className="relative group">
                  <User className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Controller
                    name="user_id"
                    control={form.control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value} disabled={!!client}>
                        <SelectTrigger className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium">
                          <SelectValue placeholder="Identify Primary Contact" />
                        </SelectTrigger>
                        <SelectContent className="glass-card premium-border">
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id} className="cursor-pointer font-medium">
                              {user.full_name} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                {form.formState.errors.user_id && (
                  <p className="text-[10px] text-rose-500 font-bold uppercase ml-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.user_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Company Entity Name</Label>
                <div className="relative group">
                  <Building2 className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    {...form.register("company_name")}
                    placeholder="e.g. Acme Technologies Ltd." 
                    className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-bold"
                  />
                </div>
                {form.formState.errors.company_name && (
                  <p className="text-[10px] text-rose-500 font-bold uppercase ml-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.company_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Operational Hub</Label>
                <div className="relative group">
                  <MapPin className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Controller
                    name="location_id"
                    control={form.control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium">
                          <SelectValue placeholder="Select Deployment Site" />
                        </SelectTrigger>
                        <SelectContent className="glass-card premium-border">
                          {locations.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id} className="cursor-pointer font-medium">
                              {loc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                {form.formState.errors.location_id && (
                  <p className="text-[10px] text-rose-500 font-bold uppercase ml-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.location_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Membership Plan Type</Label>
                <div className="relative group">
                  <Zap className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Controller
                    name="plan_type"
                    control={form.control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-black uppercase tracking-widest text-[11px]">
                          <SelectValue placeholder="Identify Subscription Tier" />
                        </SelectTrigger>
                        <SelectContent className="glass-card premium-border">
                          <SelectItem value="Hot Desk" className="cursor-pointer font-bold uppercase text-[10px]">Hot Desk Access</SelectItem>
                          <SelectItem value="Dedicated Desk" className="cursor-pointer font-bold uppercase text-[10px]">Dedicated Workstation</SelectItem>
                          <SelectItem value="Private Cabin" className="cursor-pointer font-bold uppercase text-[10px]">Private Executive Suite</SelectItem>
                          <SelectItem value="Enterprise" className="cursor-pointer font-bold uppercase text-[10px]">Enterprise Hub</SelectItem>
                          <SelectItem value="Virtual Office" className="cursor-pointer font-bold uppercase text-[10px]">Virtual Presence</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Lifecycle */}
          <div className="space-y-8">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Subscription Lifecycle</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Service Commencement</Label>
                <div className="relative group">
                  <Calendar className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    type="date"
                    {...form.register("start_date")}
                    className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Renewal / Termination Date</Label>
                <div className="relative group">
                  <Clock className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    type="date"
                    {...form.register("end_date")}
                    className="pl-11 h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Strategic Documentation */}
          <div className="space-y-8">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Strategic Documentation</span>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Account Specifications & Notes</Label>
              <div className="relative group">
                <FileText className="absolute left-4 top-4 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Textarea 
                  {...form.register("notes")}
                  placeholder="Billing specifics, customized requirements, or strategic account history..." 
                  className="pl-11 min-h-[140px] bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium pt-4"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-4 pt-6 border-t border-white/5">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setOpen(false)}
              className="h-14 px-10 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white/5 transition-all"
            >
              Discard
            </Button>
            <Button 
              type="submit" 
              disabled={form.formState.isSubmitting}
              className="primary-gradient h-14 px-12 rounded-2xl font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-primary/40 active:scale-95 transition-all"
            >
              {form.formState.isSubmitting ? (
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  Syncing Protocol...
                </div>
              ) : (
                client ? "Synchronize Account" : "Finalize Entity"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
