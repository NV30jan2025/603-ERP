"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  UserPlus, 
  UserCircle2, 
  Mail, 
  Phone, 
  Shield, 
  Lock,
  ExternalLink,
  Building2,
  Briefcase,
  CalendarCheck,
  MapPin,
  Sparkles,
  Save,
  Check,
  Copy
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROLE_LABELS, type DbUser, type UserRole } from "@/types";
import { createUser, updateUser } from "@/app/actions/users";
import { getDepartments } from "@/app/actions/hr";
import { getLocations } from "@/app/actions/locations";
import { useSession } from "@/components/auth-provider";

const userFormSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email"),
  phone: z.string().optional(),
  role: z.string().min(1, "Please select a role"),
  password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal("")),
  // Employee specific fields
  location_id: z.string().optional(),
  department_id: z.string().optional(),
  new_department: z.string().optional(),
  designation: z.string().optional(),
  join_date: z.string().optional(),
  salary: z.any().optional(),
  bonus_structure: z.string().optional(),
  pf_number: z.string().optional(),
  incentive_eligibility: z.boolean().optional(),
});

type UserFormData = z.infer<typeof userFormSchema>;

interface UserDialogProps {
  user?: DbUser;
  onSuccess: () => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function UserDialog({ user, onSuccess, trigger, open: externalOpen, onOpenChange: setExternalOpen }: UserDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = setExternalOpen !== undefined ? setExternalOpen : setInternalOpen;
  
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [provisionedDetails, setProvisionedDetails] = useState<{ email: string; password?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const { data: session } = useSession();
  const currentUserRole = (session?.user?.role || "employee") as UserRole;

  useEffect(() => {
    if (open) {
      getDepartments().then(setDepartments).catch(console.error);
      getLocations().then(setLocations).catch(console.error);
    }
  }, [open]);

  const isEditing = !!user;
  const profile = user?.employee_profiles
    ? (Array.isArray(user.employee_profiles) ? user.employee_profiles[0] : user.employee_profiles)
    : null;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: user ? {
      full_name: user.full_name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
      password: "",
      location_id: user.location_id || "",
      department_id: profile?.department_id || "",
      designation: profile?.designation || "",
      join_date: profile?.join_date ? new Date(profile.join_date).toISOString().split('T')[0] : "",
      salary: profile?.salary || "",
      bonus_structure: profile?.bonus_structure || "",
      pf_number: profile?.pf_number || "",
      incentive_eligibility: profile?.incentive_eligibility || false,
    } : {
      full_name: "",
      email: "",
      phone: "",
      role: "employee",
      password: "",
      location_id: "",
      department_id: "",
      new_department: "",
      designation: "",
      join_date: new Date().toISOString().split('T')[0],
      salary: "",
      bonus_structure: "",
      pf_number: "",
      incentive_eligibility: false,
    },
  });

  const currentRole = watch("role");
  const selectedDepartment = watch("department_id");

  const onSubmit = async (data: UserFormData) => {
    try {
      if (isEditing) {
        // Only include password if it was changed
        const updateData = { ...data };
        if (!updateData.password) delete updateData.password;
        const result = await updateUser(user.id, updateData);
        if (result?.error) {
          toast.error(result.error);
          return;
        }
        toast.success("Identity updated successfully");
        setOpen(false);
      } else {
        const result = await createUser(data);
        if (result?.error) {
          toast.error(result.error);
          return;
        }
        setProvisionedDetails({ email: data.email, password: data.password });
        setShowSuccessDialog(true);
        setOpen(false);
      }
      onSuccess();
      if (!isEditing) reset();
    } catch (error: any) {
      toast.error(error.message || "Operation failed");
    }
  };

  const copyToClipboard = () => {
    if (!provisionedDetails) return;
    const text = `Workved ERP Login Details\nEmail: ${provisionedDetails.email}\nPassword: ${provisionedDetails.password}\nLogin at: ${window.location.origin}/login`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Credentials copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const generatePassword = () => {
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let password = "";
    for (let i = 0; i < 12; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setValue("password", password, { shouldValidate: true, shouldDirty: true });
    toast.info("Random security key generated", {
      description: "Remember to save the password before closing.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 border-t border-white/20 active:scale-95 transition-all">
            <UserPlus className="h-5 w-5" />
            Provision Access
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] p-0 max-h-[90vh] overflow-y-auto border-0 glass-card shadow-2xl">
        <div className="primary-gradient p-8 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <UserCircle2 className="h-24 w-24" />
          </div>
          <DialogHeader className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <Badge variant="outline" className="bg-white/10 text-white border-white/20 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                {isEditing ? "Modify Access" : "Identity Provisioning"}
              </Badge>
            </div>
            <DialogTitle className="text-3xl font-[1000] tracking-tighter">
              {isEditing ? "Update Identity" : "Create Core Account"}
            </DialogTitle>
            <DialogDescription className="text-white/70 font-medium leading-tight">
              {isEditing 
                ? `Adjusting permissions and profile for ${user.full_name}`
                : "Establish a new identity within the Workved Spaces ERP ecosystem."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6 bg-background/50 backdrop-blur-xl">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="full_name" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Full Legal Name</Label>
              <div className="relative group">
                <UserCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="full_name" 
                  className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold"
                  placeholder="John Doe"
                  {...register("full_name")} 
                />
              </div>
              {errors.full_name && <p className="text-[10px] font-bold text-destructive px-1">{errors.full_name.message}</p>}
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Enterprise Email</Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="email" 
                  type="email"
                  className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold"
                  placeholder="john@workvedspaces.com"
                  {...register("email")} 
                />
              </div>
              {errors.email && <p className="text-[10px] font-bold text-destructive px-1">{errors.email.message}</p>}
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label htmlFor="phone" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Contact Number</Label>
              <div className="relative group">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="phone" 
                  className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold"
                  placeholder="+91 98765 43210"
                  {...register("phone")} 
                />
              </div>
            </div>

            <div className="space-y-2 col-span-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Permission Role</Label>
              <Select defaultValue={user?.role || "employee"} onValueChange={(v) => setValue("role", v as any)}>
                <SelectTrigger className="h-12 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20 font-bold">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="glass-card border-white/10">
                  {Object.entries(ROLE_LABELS)
                    .filter(([value]) => {
                      if (currentUserRole === 'hr') return value === 'employee';
                      return true;
                    })
                    .map(([value, label]) => (
                    <SelectItem key={value} value={value} className="font-bold text-xs py-3 cursor-pointer">
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {currentRole && currentRole !== "main_admin" && currentRole !== "client" && (
              <div className="grid grid-cols-2 gap-4 col-span-2 pt-4 border-t border-white/5 animate-in slide-in-from-top-2 duration-300">
                <div className="col-span-2 flex items-center gap-2 mb-2">
                  <div className="h-px flex-1 bg-white/5" />
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[9px] font-black uppercase tracking-widest py-1">
                    Workplace Assignment
                  </Badge>
                  <div className="h-px flex-1 bg-white/5" />
                </div>
                
                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Reporting Department</Label>
                  <Select 
                    defaultValue={profile?.department_id || ""}
                    onValueChange={(v) => setValue("department_id", v)}
                  >
                    <SelectTrigger className="h-12 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20 font-bold">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10">
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id} className="font-bold text-xs py-3 cursor-pointer">
                          {dept.name}
                        </SelectItem>
                      ))}
                      <SelectItem value="other" className="font-bold text-xs py-3 cursor-pointer text-amber-500">
                        + Add New Department
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedDepartment === "other" && (
                  <div className="space-y-2 col-span-2 sm:col-span-1 animate-in zoom-in duration-300">
                    <Label htmlFor="new_department" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">New Department Name</Label>
                    <div className="relative group">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-amber-500 transition-colors" />
                      <Input 
                        id="new_department" 
                        className="pl-10 h-12 rounded-xl bg-amber-500/5 border-amber-500/20 focus:border-amber-500/50 focus:ring-amber-500/20 transition-all font-bold text-xs"
                        placeholder="e.g. Innovation Lab"
                        {...register("new_department")} 
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label htmlFor="designation" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Official Designation</Label>
                  <div className="relative group">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input 
                      id="designation" 
                      className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold text-xs"
                      placeholder="e.g. Center Head"
                      {...register("designation")} 
                    />
                  </div>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Primary Deployment Hub</Label>
                  <Select 
                    defaultValue={user?.location_id || ""} 
                    onValueChange={(v) => setValue("location_id", v)}
                  >
                    <SelectTrigger className="h-12 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20 font-bold">
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10">
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id} className="font-bold text-xs py-3 cursor-pointer">
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label htmlFor="join_date" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Onboarding Date</Label>
                  <div className="relative group">
                    <CalendarCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input 
                      id="join_date" 
                      type="date"
                      className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold text-xs"
                      {...register("join_date")} 
                    />
                  </div>
                </div>

                <div className="col-span-2 flex items-center gap-2 mt-4 mb-2">
                  <div className="h-px flex-1 bg-white/5" />
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[9px] font-black uppercase tracking-widest py-1">
                    Payroll & Financials
                  </Badge>
                  <div className="h-px flex-1 bg-white/5" />
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label htmlFor="salary" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Base Monthly Salary (₹)</Label>
                  <div className="relative group">
                    <Input 
                      id="salary" 
                      type="number"
                      className="h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold text-xs"
                      placeholder="e.g. 50000"
                      {...register("salary")} 
                    />
                  </div>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label htmlFor="pf_number" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">PF Account Number</Label>
                  <div className="relative group">
                    <Input 
                      id="pf_number" 
                      className="h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold text-xs"
                      placeholder="e.g. MH/BAN/12345/678"
                      {...register("pf_number")} 
                    />
                  </div>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label htmlFor="bonus_structure" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Bonus Details / Structure</Label>
                  <div className="relative group">
                    <Input 
                      id="bonus_structure" 
                      className="h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold text-xs"
                      placeholder="e.g. 10% Performance Bonus"
                      {...register("bonus_structure")} 
                    />
                  </div>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1 flex flex-col justify-end pb-3 pl-1">
                  <div className="flex items-center gap-2">
                    <input 
                      id="incentive_eligibility" 
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/10 bg-white/5 text-primary focus:ring-primary/20 focus:ring-opacity-50 cursor-pointer"
                      {...register("incentive_eligibility")}
                    />
                    <Label htmlFor="incentive_eligibility" className="text-xs font-bold text-muted-foreground cursor-pointer select-none">
                      Eligible for Incentives
                    </Label>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 col-span-2">
              <Label htmlFor="password" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                {isEditing ? "Security Key (Leave blank to keep current)" : "Initial Security Key"}
              </Label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="password" 
                  type="text"
                  className="pl-10 pr-24 h-12 rounded-xl bg-white/5 border-white/10 focus:border-primary/30 focus:ring-primary/20 transition-all font-bold"
                  placeholder="••••••••"
                  {...register("password")} 
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={generatePassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 px-2 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-primary/10 hover:text-primary transition-all gap-1 border border-white/5"
                >
                  <Sparkles className="h-3 w-3" />
                  Generate
                </Button>
              </div>
              {errors.password && <p className="text-[10px] font-bold text-destructive px-1">{errors.password.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="h-12 px-6 rounded-xl font-bold uppercase text-[10px] tracking-widest hover:bg-white/5"
            >
              Discard
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="primary-gradient h-12 px-8 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20 group border-t border-white/20 active:scale-95 transition-all"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2 group-hover:rotate-12 transition-transform" />
                  {isEditing ? "Commit Changes" : "Confirm Provisioning"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>

      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-[450px] p-0 max-h-[90vh] overflow-y-auto border-0 glass-card shadow-2xl">
          <div className="bg-emerald-600 p-8 text-white relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Shield className="h-24 w-24" />
            </div>
            <DialogHeader className="relative z-10 text-center">
              <div className="flex justify-center mb-4">
                <div className="h-16 w-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20 animate-in zoom-in duration-500">
                  <Check className="h-8 w-8 text-white" />
                </div>
              </div>
              <DialogTitle className="text-3xl font-[1000] tracking-tighter">
                Provisioning Success
              </DialogTitle>
              <DialogDescription className="text-white/80 font-medium">
                New identity has been established. You can now share these credentials with the user.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-8 space-y-6 bg-background/50 backdrop-blur-xl">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Account Email</Label>
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl font-bold flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  {provisionedDetails?.email}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Initial Security Key</Label>
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl font-mono font-bold flex items-center gap-2">
                  <Lock className="h-4 w-4 text-primary" />
                  {provisionedDetails?.password}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <ExternalLink className="h-4 w-4 text-primary" />
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-muted-foreground">
                Upon first login, the user will be automatically prompted to establish a new permanent password for enhanced security.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="ghost"
                onClick={() => setShowSuccessDialog(false)}
                className="h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Close
              </Button>
              <Button
                onClick={copyToClipboard}
                className="primary-gradient h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest gap-2 shadow-xl shadow-primary/20"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied!" : "Copy Details"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
