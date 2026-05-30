"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus, 
  Package, 
  MapPin, 
  Calendar, 
  IndianRupee, 
  Info, 
  X, 
  Box,
  Tag,
  Hash,
  Activity,
  FileText,
  AlertCircle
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
import { createAsset, updateAsset } from "@/app/actions/assets";
import { getLocations } from "@/app/actions/locations";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DbLocation } from "@/types";

const assetSchema = z.object({
  name: z.string().min(2, "Asset name is required"),
  category: z.string().min(2, "Category is required"),
  serial_number: z.string().optional().or(z.literal("")),
  location_id: z.string().min(1, "Location deployment is required"),
  status: z.enum(["active", "maintenance", "broken", "retired"]),
  purchase_date: z.string().optional().or(z.literal("")),
  purchase_cost: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z.number().nonnegative().optional()
  ),
  notes: z.string().optional().or(z.literal("")),
});

type AssetFormValues = z.infer<typeof assetSchema>;

interface AssetDialogProps {
  asset?: any;
  onSuccess: () => void;
  trigger?: React.ReactNode;
}

export function AssetDialog({ asset, onSuccess, trigger }: AssetDialogProps) {
  const [open, setOpen] = useState(false);
  const [locations, setLocations] = useState<DbLocation[]>([]);

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema) as any,
    defaultValues: {
      name: "",
      category: "",
      serial_number: "",
      location_id: "",
      status: "active",
      purchase_date: "",
      purchase_cost: 0,
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      getLocations().then(setLocations);
      if (asset) {
        form.reset({
          name: asset.name || "",
          category: asset.category || "",
          serial_number: asset.serial_number || "",
          location_id: asset.location_id || "",
          status: asset.status || "active",
          purchase_date: asset.purchase_date ? asset.purchase_date.split("T")[0] : "",
          purchase_cost: asset.purchase_cost || 0,
          notes: asset.notes || "",
        });
      } else {
        form.reset({
          name: "",
          category: "",
          serial_number: "",
          location_id: "",
          status: "active",
          purchase_date: "",
          purchase_cost: 0,
          notes: "",
        });
      }
    }
  }, [open, asset, form]);

  const onSubmit = async (values: AssetFormValues) => {
    try {
      if (asset) {
        await updateAsset(asset.id, values);
        toast.success("Asset intelligence updated successfully");
      } else {
        await createAsset(values);
        toast.success("New asset registered in the system");
      }
      setOpen(false);
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || "Failed to synchronize asset data");
    }
  };

  const onRefresh = () => {
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 active:scale-95 transition-all">
            <Plus className="h-5 w-5" />
            Register Asset
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden glass-card premium-border border-none shadow-2xl">
        <div className="relative h-24 bg-primary flex items-center px-8 overflow-hidden">
          <div className="absolute inset-0 primary-gradient opacity-90" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_-20%,rgba(255,255,255,0.2),transparent)]" />
          <div className="relative z-10 flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-xl">
              <Package className="h-7 w-7 text-white" />
            </div>
            <div className="space-y-0.5">
              <DialogTitle className="text-2xl font-black text-white uppercase tracking-tight">
                {asset ? "Update Asset" : "Register Asset"}
              </DialogTitle>
              <DialogDescription className="text-white/70 font-medium">
                Inventory Intelligence & Asset Management
              </DialogDescription>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 text-white/50 hover:text-white hover:bg-white/10 rounded-xl"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit as any)} className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* Core Identity Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <Tag className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Core Identity</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Asset Name</Label>
                <div className="relative group">
                  <Box className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    {...form.register("name")}
                    placeholder="e.g. Ergonomic Office Chair" 
                    className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
                {form.formState.errors.name && (
                  <p className="text-[10px] text-rose-500 font-bold uppercase ml-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Category</Label>
                <div className="relative group">
                  <Tag className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    {...form.register("category")}
                    placeholder="e.g. Furniture / IT Hardware" 
                    className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
                {form.formState.errors.category && (
                  <p className="text-[10px] text-rose-500 font-bold uppercase ml-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.category.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Serial Number</Label>
                <div className="relative group">
                  <Hash className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    {...form.register("serial_number")}
                    placeholder="Optional Identification" 
                    className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Deployment Location</Label>
                <div className="relative group">
                  <MapPin className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Controller
                    name="location_id"
                    control={form.control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium">
                          <SelectValue placeholder="Select Hub" />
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
            </div>
          </div>

          {/* Status & Valuation Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <Activity className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Lifecycle & Valuation</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Current Status</Label>
                <div className="relative group">
                  <Activity className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Controller
                    name="status"
                    control={form.control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="glass-card premium-border">
                          <SelectItem value="active" className="cursor-pointer font-medium">Operational</SelectItem>
                          <SelectItem value="maintenance" className="cursor-pointer font-medium">Under Maintenance</SelectItem>
                          <SelectItem value="broken" className="cursor-pointer font-medium text-rose-500">Broken / Issues</SelectItem>
                          <SelectItem value="retired" className="cursor-pointer font-medium text-slate-500">Retired</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Purchase Valuation (₹)</Label>
                <div className="relative group">
                  <IndianRupee className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    type="number"
                    step="0.01"
                    {...form.register("purchase_cost")}
                    placeholder="Cost basis" 
                    className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Acquisition Date</Label>
                <div className="relative group">
                  <Calendar className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    type="date"
                    {...form.register("purchase_date")}
                    className="pl-11 h-11 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Documentation Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Internal Documentation</span>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">System Notes & Remarks</Label>
              <div className="relative group">
                <Info className="absolute left-4 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Textarea 
                  {...form.register("notes")}
                  placeholder="Technical specifications, maintenance history, or warranty details..." 
                  className="pl-11 min-h-[120px] bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all font-medium pt-3"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setOpen(false)}
              className="h-12 px-8 rounded-2xl font-bold hover:bg-white/5 transition-all"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={form.formState.isSubmitting}
              className="primary-gradient h-12 px-10 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-primary/30 active:scale-95 transition-all"
            >
              {form.formState.isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Syncing...
                </div>
              ) : (
                asset ? "Sync Changes" : "Register Asset"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
