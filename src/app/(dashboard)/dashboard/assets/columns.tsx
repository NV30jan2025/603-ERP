"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { 
  MoreHorizontal, 
  Pencil, 
  Trash2, 
  Package, 
  MapPin, 
  Calendar, 
  IndianRupee,
  Toolbox,
  AlertCircle,
  Archive
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { AssetDialog } from "./asset-dialog";
import { deleteAsset } from "@/app/actions/assets";
import { toast } from "sonner";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";

export const getColumns = (onRefresh: () => void): ColumnDef<any>[] => [
  {
    accessorKey: "name",
    header: "Asset Identity",
    cell: ({ row }) => {
      const asset = row.original;
      return (
        <div className="flex items-center gap-4 py-1">
          <div className="relative group">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary transition-all group-hover:scale-110 group-hover:rotate-3 shadow-sm border border-primary/20">
              <Package className="h-6 w-6" />
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-sm tracking-tight group-hover:text-primary transition-colors">
              {asset.name}
            </span>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              <span className="px-1.5 py-0.5 rounded bg-secondary/50 border border-border/50">
                {asset.category}
              </span>
              {asset.serial_number && (
                <span className="opacity-60">SN: {asset.serial_number}</span>
              )}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "locations.name",
    header: "Deployment",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs font-bold tracking-tight">
          <div className="h-6 w-6 rounded-lg bg-primary/5 flex items-center justify-center border border-primary/10">
            <MapPin className="h-3 w-3 text-primary" />
          </div>
          {row.original.locations?.name || (
            <span className="text-muted-foreground/60 italic font-medium">Unassigned Hub</span>
          )}
        </div>
        {row.original.locations?.address && (
          <span className="text-[10px] text-muted-foreground/50 truncate max-w-[150px] ml-8">
            {row.original.locations.address}
          </span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Inventory Status",
    cell: ({ row }) => {
      const status = row.original.status;
      
      const statusMap: Record<string, { label: string; icon: any; color: string; bg: string }> = {
        active: { label: "Operational", icon: Package, color: "text-emerald-600", bg: "bg-emerald-500/10 border-emerald-500/20" },
        maintenance: { label: "Maintenance", icon: Toolbox, color: "text-amber-600", bg: "bg-amber-500/10 border-amber-500/20" },
        broken: { label: "Out of Order", icon: AlertCircle, color: "text-rose-600", bg: "bg-rose-500/10 border-rose-500/20" },
        retired: { label: "Decommissioned", icon: Archive, color: "text-slate-600", bg: "bg-slate-500/10 border-slate-500/20" },
      };

      const config = statusMap[status] || statusMap.active;
      const Icon = config.icon;

      return (
        <Badge 
          className={cn(
            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm flex items-center gap-2 w-fit",
            config.bg,
            config.color
          )}
        >
          <div className={cn("h-1.5 w-1.5 rounded-full", status === "active" ? "bg-emerald-500 animate-pulse" : status === "broken" ? "bg-rose-500" : "bg-current")} />
          <Icon className="h-3 w-3" />
          {config.label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "purchase_cost",
    header: "Valuation",
    cell: ({ row }) => {
      const cost = row.original.purchase_cost;
      const date = row.original.purchase_date;

      return (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs font-black tracking-tight text-foreground/90">
            <IndianRupee className="h-3 w-3 text-muted-foreground" />
            {cost ? Number(cost).toLocaleString("en-IN") : "0.00"}
          </div>
          {date && (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground/50 font-medium">
              <Calendar className="h-2.5 w-2.5" />
              {format(new Date(date), "MMM yyyy")}
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const asset = row.original;

      const handleDelete = async () => {
        if (!confirm("Are you sure you want to purge this asset record?")) return;
        try {
          await deleteAsset(asset.id);
          toast.success("Asset record purged from registry");
          onRefresh();
        } catch (error) {
          toast.error("Security/System error: Failed to purge record");
        }
      };

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 w-10 p-0 cursor-pointer rounded-xl hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all">
              <span className="sr-only">Open management menu</span>
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px] glass-card premium-border p-2">
            <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1.5">
              Asset Lifecycle
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/5" />
            
            <AssetDialog 
              asset={asset} 
              onSuccess={onRefresh} 
              trigger={
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2">
                  <Pencil className="h-4 w-4 text-primary" />
                  Modify Details
                </DropdownMenuItem>
              }
            />

            <PermissionGate permission="assets:delete">
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem onClick={handleDelete} className="text-red-500 focus:text-red-600 cursor-pointer rounded-lg font-bold text-xs gap-2 py-2 focus:bg-red-500/5">
                <Trash2 className="h-4 w-4" />
                Purge Asset
              </DropdownMenuItem>
            </PermissionGate>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
