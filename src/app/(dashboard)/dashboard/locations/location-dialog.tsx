"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Building2, 
  MapPin, 
  Users, 
  Phone, 
  Mail, 
  Plus, 
  Globe, 
  Hash,
  ShieldCheck,
  AlertCircle
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createLocation, updateLocation } from "@/app/actions/locations";
import { toast } from "sonner";
import { type DbLocation } from "@/types";
import { cn } from "@/lib/utils";

const locationFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().min(5, "Valid pincode required"),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1"),
  occupied_seats: z.coerce.number().min(0, "Cannot be negative"),
  gmaps_url: z.string().optional().or(z.literal("")),
  lat: z.any().optional(),
  lng: z.any().optional(),
});

function parseCoordinatesFromGmaps(url: string) {
  if (!url) return null;
  const pattern1 = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
  const match1 = url.match(pattern1);
  if (match1) {
    return { lat: parseFloat(match1[1]), lng: parseFloat(match1[2]) };
  }
  const pattern2 = /[?&](?:q|query|daddr|saddr)=(-?\d+\.\d+),(-?\d+\.\d+)/;
  const match2 = url.match(pattern2);
  if (match2) {
    return { lat: parseFloat(match2[1]), lng: parseFloat(match2[2]) };
  }
  const pattern3 = /(-?\d+\.\d+),(-?\d+\.\d+)/;
  const match3 = url.match(pattern3);
  if (match3) {
    const lat = parseFloat(match3[1]);
    const lng = parseFloat(match3[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  return null;
}

type LocationFormData = z.infer<typeof locationFormSchema>;

interface LocationDialogProps {
  location?: DbLocation | null;
  onSuccess: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function LocationDialog({
  location,
  onSuccess,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: LocationDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = setControlledOpen ?? setInternalOpen;

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationFormSchema) as any,
    defaultValues: {
      name: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      phone: "",
      email: "",
      capacity: 0,
      occupied_seats: 0,
      gmaps_url: "",
      lat: "",
      lng: "",
    },
  });

  useEffect(() => {
    if (location) {
      form.reset({
        name: location.name,
        address: location.address,
        city: location.city,
        state: location.state,
        pincode: location.pincode,
        phone: location.phone || "",
        email: location.email || "",
        capacity: location.capacity || 0,
        occupied_seats: location.occupied_seats ?? 0,
        gmaps_url: location.gmaps_url || "",
        lat: location.lat || "",
        lng: location.lng || "",
      });
    } else {
      form.reset({
        name: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        phone: "",
        email: "",
        capacity: 0,
        occupied_seats: 0,
        gmaps_url: "",
        lat: "",
        lng: "",
      });
    }
  }, [location, form, open]);

  const onSubmit = async (data: LocationFormData) => {
    try {
      const sanitizedData = {
        ...data,
        lat: data.lat === "" || data.lat === undefined || data.lat === null ? null : Number(data.lat),
        lng: data.lng === "" || data.lng === undefined || data.lng === null ? null : Number(data.lng),
        gmaps_url: data.gmaps_url || null,
      };
      if (location) {
        await updateLocation(location.id, sanitizedData);
        toast.success("Facility specifications updated");
      } else {
        await createLocation(sanitizedData);
        toast.success("New node added to the network");
      }
      onSuccess();
      setOpen(false);
      form.reset();
    } catch (error: any) {
      toast.error(error.message || "Failed to finalize facility protocol");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-[700px] max-h-[92vh] overflow-y-auto no-scrollbar p-0 border-none glass-card shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="relative h-24 bg-gradient-to-br from-primary via-primary/80 to-indigo-600 px-8 flex items-center">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20" />
          <div className="relative z-10 flex items-center justify-between w-full text-white">
            <div className="space-y-0.5">
              <DialogTitle className="text-xl font-[1000] tracking-tighter uppercase">
                {location ? "Node Maintenance" : "New Facility Node"}
              </DialogTitle>
              <DialogDescription className="text-white/70 font-bold text-[9px] uppercase tracking-[0.2em]">
                {location ? `Updating parameters for: ${location.name}` : "Configure new regional infrastructure"}
              </DialogDescription>
            </div>
            <div className="h-12 w-12 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-2xl">
              <Building2 className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Basic Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-1 w-6 bg-primary rounded-full" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Primary Identity</span>
                </div>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                        <Building2 className="h-3 w-3" /> Facility Name
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            placeholder="e.g. Workved Spaces - BKC Hub"
                            {...field} 
                            className="pl-9 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 focus:border-primary/50 transition-all font-bold text-xs"
                          />
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[9px] font-bold uppercase tracking-tighter" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="capacity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                        <Users className="h-3 w-3" /> Total Capacity
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            type="number" 
                            {...field} 
                            className="pl-9 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 focus:border-primary/50 transition-all font-bold text-xs"
                          />
                          <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-muted-foreground/40 uppercase">Seats</div>
                        </div>
                      </FormControl>
                      <FormMessage className="text-[9px] font-bold uppercase tracking-tighter" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="occupied_seats"
                  render={({ field }) => {
                    const cap = form.watch("capacity") || 0;
                    const occ = Number(field.value) || 0;
                    const pct = cap > 0 ? Math.min(Math.round((occ / cap) * 100), 100) : 0;
                    const barColor = pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-indigo-500";
                    return (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                          <Users className="h-3 w-3 text-indigo-500" /> Occupied Seats
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              min={0}
                              {...field}
                              className="pl-9 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 focus:border-indigo-500/50 transition-all font-bold text-xs"
                            />
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-indigo-500/50" />
                            {cap > 0 && (
                              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                                <div className="w-10 h-1 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                                  <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-[9px] font-black text-muted-foreground/50">{pct}%</span>
                              </div>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage className="text-[9px] font-bold uppercase tracking-tighter" />
                      </FormItem>
                    );
                  }}
                />

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Support Line</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input {...field} className="pl-8.5 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 transition-all font-bold text-xs" />
                            <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Protocol Email</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type="email" {...field} className="pl-8.5 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 transition-all font-bold text-xs" />
                            <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Right Column: Address/Location */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-1 w-6 bg-indigo-500 rounded-full" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Geospatial Data</span>
                </div>

                <FormField
                  control={form.control}
                  name="gmaps_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-indigo-500" /> Google Maps URL
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://google.com/maps/place/..."
                          {...field}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            const coords = parseCoordinatesFromGmaps(e.target.value);
                            if (coords) {
                              form.setValue("lat", coords.lat);
                              form.setValue("lng", coords.lng);
                              toast.success(`Parsed coordinates: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
                            }
                          }}
                          className="h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 focus:border-indigo-500/50 transition-all font-bold text-xs"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="lat"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Latitude</FormLabel>
                        <FormControl>
                          <Input 
                            type="number"
                            step="any"
                            placeholder="e.g. 19.06428"
                            {...field} 
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : "")}
                            className="h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 font-bold text-xs" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lng"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Longitude</FormLabel>
                        <FormControl>
                          <Input 
                            type="number"
                            step="any"
                            placeholder="e.g. 72.83548"
                            {...field} 
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : "")}
                            className="h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 font-bold text-xs" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-indigo-500" /> Street Address
                      </FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          className="min-h-[85px] rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 focus:border-indigo-500/50 transition-all font-medium text-xs leading-relaxed"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Hub City</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 font-bold text-xs uppercase" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Region/State</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 font-bold text-xs uppercase" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="pincode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">Postal Zone</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input {...field} className="pl-8.5 h-10 rounded-xl bg-slate-100/50 dark:bg-secondary/30 border-black/10 dark:border-white/10 font-black tracking-widest text-xs" />
                          <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="rounded-xl bg-indigo-500/5 border border-indigo-500/10 p-3 flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-200">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-700/80 dark:text-indigo-400">Security & Provisioning</p>
                <p className="text-[9px] font-medium text-muted-foreground/70 leading-relaxed">
                  Nodes added to the network will inherit default security protocols. Ensure address verification is complete before deploying personnel.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                className="h-10 px-6 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] hover:bg-secondary/50"
              >
                Abort Changes
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="h-10 px-8 rounded-xl primary-gradient font-black text-[9px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 border-t border-white/10 active:scale-95 transition-all animate-pulse"
              >
                {form.formState.isSubmitting ? (
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Processing...
                  </div>
                ) : (
                  location ? "Finalize Protocol" : "Initialize Node"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
