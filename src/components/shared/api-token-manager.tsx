"use client";

import * as React from "react";
import {
  Key,
  Plus,
  Copy,
  Check,
  Trash2,
  Ban,
  Globe,
  MapPin,
  Clock,
  Shield,
  AlertTriangle,
  RefreshCw,
  Pencil,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getApiKeys,
  createApiKey,
  revokeApiKey,
  deleteApiKey,
  updateApiKeyLabel,
  API_SCOPES,
} from "@/app/actions/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

type ApiKey = {
  id: string;
  label: string;
  scopes: string[];
  location_id: string | null;
  location?: { name: string } | null;
  is_active: boolean;
  created_at: string;
  expires_at: string | null;
  created_by_user?: { id: string; full_name: string; email: string } | null;
};

type Location = {
  id: string;
  name: string;
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-500",
  revoked: "bg-red-500/10 text-red-500",
  expired: "bg-amber-500/10 text-amber-500",
};

function getKeyStatus(key: ApiKey): "active" | "revoked" | "expired" {
  if (!key.is_active) return "revoked";
  if (key.expires_at && new Date(key.expires_at) < new Date()) return "expired";
  return "active";
}

export function ApiTokenManager() {
  const [keys, setKeys] = React.useState<ApiKey[]>([]);
  const [locations, setLocations] = React.useState<Location[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);

  // Create dialog state
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newLabel, setNewLabel] = React.useState("");
  const [newScopes, setNewScopes] = React.useState<string[]>([]);
  const [newLocationId, setNewLocationId] = React.useState<string>("");
  const [expiryOption, setExpiryOption] = React.useState<"never" | "30" | "90" | "custom">("never");
  const [customExpiry, setCustomExpiry] = React.useState("");

  // Raw key reveal state
  const [revealOpen, setRevealOpen] = React.useState(false);
  const [rawKey, setRawKey] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  // Revoke dialog state
  const [revokeTarget, setRevokeTarget] = React.useState<ApiKey | null>(null);
  const [revoking, setRevoking] = React.useState(false);

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<ApiKey | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // Edit label state
  const [editTarget, setEditTarget] = React.useState<ApiKey | null>(null);
  const [editLabel, setEditLabel] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const fetchKeys = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await getApiKeys();
      setKeys(data);
    } catch (error: any) {
      toast.error("Failed to load API keys: " + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLocations = React.useCallback(async () => {
    try {
      const { data } = await createAdminClient()
        .from("locations")
        .select("id, name")
        .order("name");
      setLocations(data ?? []);
    } catch {
      // Locations are optional, silently fail
    }
  }, []);

  React.useEffect(() => {
    fetchKeys();
    fetchLocations();
  }, [fetchKeys, fetchLocations]);

  // ── Create ──
  const resetCreateForm = () => {
    setNewLabel("");
    setNewScopes([]);
    setNewLocationId("");
    setExpiryOption("never");
    setCustomExpiry("");
  };

  const computeExpiry = (): string | null => {
    if (expiryOption === "never") return null;
    const d = new Date();
    if (expiryOption === "30") d.setDate(d.getDate() + 30);
    else if (expiryOption === "90") d.setDate(d.getDate() + 90);
    else if (expiryOption === "custom" && customExpiry) return new Date(customExpiry).toISOString();
    else return null;
    return d.toISOString();
  };

  const handleCreate = async () => {
    if (!newLabel.trim()) {
      toast.error("Label is required");
      return;
    }
    if (newScopes.length === 0) {
      toast.error("Select at least one scope");
      return;
    }
    setCreating(true);
    try {
      const result = await createApiKey({
        label: newLabel.trim(),
        scopes: newScopes,
        locationId: newLocationId || null,
        expiresAt: computeExpiry(),
      });
      // rpc returns an array; grab the first row
      const row = Array.isArray(result) ? result[0] : result;
      setRawKey(row?.raw_key ?? "");
      setCreateOpen(false);
      resetCreateForm();
      setRevealOpen(true);
      await fetchKeys();
      toast.success("API key generated successfully");
    } catch (error: any) {
      toast.error("Failed to create API key: " + error.message);
    } finally {
      setCreating(false);
    }
  };

  // ── Revoke ──
  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await revokeApiKey(revokeTarget.id);
      setRevokeTarget(null);
      await fetchKeys();
      toast.success("API key revoked");
    } catch (error: any) {
      toast.error("Failed to revoke key: " + error.message);
    } finally {
      setRevoking(false);
    }
  };

  // ── Delete ──
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteApiKey(deleteTarget.id);
      setDeleteTarget(null);
      await fetchKeys();
      toast.success("API key deleted permanently");
    } catch (error: any) {
      toast.error("Failed to delete key: " + error.message);
    } finally {
      setDeleting(false);
    }
  };

  // ── Edit Label ──
  const handleEditLabel = async () => {
    if (!editTarget || !editLabel.trim()) return;
    setSaving(true);
    try {
      await updateApiKeyLabel(editTarget.id, editLabel.trim());
      setEditTarget(null);
      await fetchKeys();
      toast.success("Label updated");
    } catch (error: any) {
      toast.error("Failed to update label: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  // ── Copy ──
  const handleCopy = async () => {
    await navigator.clipboard.writeText(rawKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleScope = (scope: string) => {
    setNewScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const formatDate = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // ── Loading State ──
  if (loading) {
    return (
      <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden">
        <CardHeader className="p-8 pb-0">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-2xl" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </CardContent>
      </Card>
    );
  }

  // ── Empty State ──
  if (keys.length === 0) {
    return (
      <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden">
        <CardContent className="p-16 flex flex-col items-center justify-center text-center space-y-6">
          <div className="h-20 w-20 rounded-3xl bg-primary/10 flex items-center justify-center">
            <Key className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-black uppercase tracking-tight">No API Keys</h3>
            <p className="text-sm font-medium text-muted-foreground max-w-sm">
              Generate your first API key to enable external integrations
            </p>
          </div>
          <Button
            onClick={() => setCreateOpen(true)}
            className="rounded-2xl h-12 px-8 font-black uppercase tracking-widest text-[11px] gap-2"
          >
            <Plus className="h-4 w-4" />
            Generate New Key
          </Button>

          {/* Create Dialog */}
          <CreateDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            newLabel={newLabel}
            setNewLabel={setNewLabel}
            newScopes={newScopes}
            toggleScope={toggleScope}
            newLocationId={newLocationId}
            setNewLocationId={setNewLocationId}
            expiryOption={expiryOption}
            setExpiryOption={setExpiryOption}
            customExpiry={customExpiry}
            setCustomExpiry={setCustomExpiry}
            creating={creating}
            handleCreate={handleCreate}
            locations={locations}
          />
        </CardContent>
      </Card>
    );
  }

  // ── Main View ──
  return (
    <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden">
      <CardHeader className="p-8 pb-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner">
              <Key className="h-8 w-8 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-black uppercase tracking-tight">
                API Key Management
              </CardTitle>
              <CardDescription className="text-sm font-medium">
                Provision and govern programmatic access credentials
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={fetchKeys}
              className="h-10 w-10 rounded-xl"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => setCreateOpen(true)}
              className="rounded-2xl h-11 px-6 font-black uppercase tracking-widest text-[11px] gap-2"
            >
              <Plus className="h-4 w-4" />
              Generate New Key
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-8 space-y-4">
        <div className="rounded-2xl border border-border/60 overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[1fr_1fr_auto_auto_auto_auto] gap-4 items-center px-6 py-3 bg-muted/30 border-b border-border/40">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Label</span>
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Scopes</span>
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Location</span>
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Status</span>
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Expires</span>
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Actions</span>
          </div>

          {/* Table Rows */}
          <div className="divide-y divide-border/40">
            {keys.map((key, i) => (
              <div
                key={key.id}
                className={cn(
                  "grid grid-cols-[1fr_1fr_auto_auto_auto_auto] gap-4 items-center px-6 py-4 hover:bg-muted/20 transition-colors",
                  i === 0 && "animate-in fade-in slide-in-from-bottom-2 duration-400"
                )}
              >
                {/* Label */}
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-black uppercase tracking-tight truncate">
                    {key.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-medium">
                    {formatDate(key.created_at)}
                  </span>
                </div>

                {/* Scopes */}
                <div className="flex flex-wrap gap-1.5">
                  {key.scopes.map((scope) => (
                    <Badge
                      key={scope}
                      className="bg-primary/10 text-primary border-0 rounded-lg text-[9px] font-bold uppercase tracking-widest px-2 py-0.5"
                    >
                      {scope}
                    </Badge>
                  ))}
                </div>

                {/* Location */}
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground whitespace-nowrap">
                  {key.location?.name ? (
                    <>
                      <MapPin className="h-3.5 w-3.5" />
                      {key.location.name}
                    </>
                  ) : (
                    <>
                      <Globe className="h-3.5 w-3.5" />
                      Global
                    </>
                  )}
                </div>

                {/* Status */}
                {(() => {
                  const status = getKeyStatus(key);
                  return (
                    <Badge
                      className={cn(
                        "border-0 rounded-lg text-[9px] font-black uppercase tracking-widest px-3 py-1",
                        STATUS_STYLES[status]
                      )}
                    >
                      {status}
                    </Badge>
                  );
                })()}

                {/* Expires */}
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5" />
                  {key.expires_at ? formatDate(key.expires_at) : "Never"}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-lg"
                    onClick={() => {
                      setEditTarget(key);
                      setEditLabel(key.label);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  {getKeyStatus(key) === "active" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg text-amber-500 hover:text-amber-600 hover:bg-amber-500/10"
                      onClick={() => setRevokeTarget(key)}
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    onClick={() => setDeleteTarget(key)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center pt-2">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
            <Shield className="h-3.5 w-3.5" />
            {keys.length} Key{keys.length !== 1 ? "s" : ""} Registered
          </div>
        </div>
      </CardContent>

      {/* ── Create Dialog ── */}
      <CreateDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateForm();
        }}
        newLabel={newLabel}
        setNewLabel={setNewLabel}
        newScopes={newScopes}
        toggleScope={toggleScope}
        newLocationId={newLocationId}
        setNewLocationId={setNewLocationId}
        expiryOption={expiryOption}
        setExpiryOption={setExpiryOption}
        customExpiry={customExpiry}
        setCustomExpiry={setCustomExpiry}
        creating={creating}
        handleCreate={handleCreate}
        locations={locations}
      />

      {/* ── Raw Key Reveal Dialog ── */}
      <Dialog
        open={revealOpen}
        onOpenChange={(open) => {
          if (!open) {
            setRevealOpen(false);
            setRawKey("");
            setCopied(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <DialogTitle className="text-base font-black uppercase tracking-tight">
                  Save Your API Key
                </DialogTitle>
                <DialogDescription className="text-xs font-bold text-amber-600 uppercase tracking-widest mt-1">
                  Save this key — it won't be shown again!
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <Separator className="bg-border/60" />
          <div className="space-y-4">
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4 relative group">
              <code className="text-xs font-mono break-all leading-relaxed select-all">
                {rawKey}
              </code>
              <Button
                variant="secondary"
                size="sm"
                className="absolute top-2 right-2 h-7 px-3 text-[9px] font-black uppercase tracking-widest gap-1.5"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setRevealOpen(false);
                setRawKey("");
                setCopied(false);
              }}
              className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px] w-full"
            >
              I've Saved This Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Revoke Confirmation Dialog ── */}
      <Dialog open={!!revokeTarget} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Ban className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <DialogTitle className="text-base font-black uppercase tracking-tight">
                  Revoke API Key
                </DialogTitle>
                <DialogDescription className="text-xs font-medium mt-1">
                  Revoke <span className="font-bold">{revokeTarget?.label}</span>? This will
                  immediately disable all API access for this key.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <Separator className="bg-border/60" />
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  variant="outline"
                  className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px]"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              onClick={handleRevoke}
              disabled={revoking}
              className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px] bg-amber-500 hover:bg-amber-600 text-white gap-2"
            >
              {revoking && <RefreshCw className="h-3 w-3 animate-spin" />}
              Revoke Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <DialogTitle className="text-base font-black uppercase tracking-tight">
                  Delete API Key
                </DialogTitle>
                <DialogDescription className="text-xs font-medium mt-1">
                  Permanently delete <span className="font-bold">{deleteTarget?.label}</span>?
                  This cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <Separator className="bg-border/60" />
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  variant="outline"
                  className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px]"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px] gap-2"
            >
              {deleting && <RefreshCw className="h-3 w-3 animate-spin" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Label Dialog ── */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase tracking-tight">
              Edit Key Label
            </DialogTitle>
            <DialogDescription className="text-xs font-medium">
              Update the display label for this API key
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
              Label
            </Label>
            <Input
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              placeholder="e.g. Production Integration"
              className="h-12 bg-muted/30 border-border/40 rounded-xl px-4 font-bold"
            />
          </div>
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  variant="outline"
                  className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px]"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              onClick={handleEditLabel}
              disabled={saving || !editLabel.trim()}
              className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px] gap-2"
            >
              {saving && <RefreshCw className="h-3 w-3 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ── Create Dialog Sub-Component ──
function CreateDialog({
  open,
  onOpenChange,
  newLabel,
  setNewLabel,
  newScopes,
  toggleScope,
  newLocationId,
  setNewLocationId,
  expiryOption,
  setExpiryOption,
  customExpiry,
  setCustomExpiry,
  creating,
  handleCreate,
  locations,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newLabel: string;
  setNewLabel: (v: string) => void;
  newScopes: string[];
  toggleScope: (scope: string) => void;
  newLocationId: string;
  setNewLocationId: (v: string) => void;
  expiryOption: "never" | "30" | "90" | "custom";
  setExpiryOption: (v: "never" | "30" | "90" | "custom") => void;
  customExpiry: string;
  setCustomExpiry: (v: string) => void;
  creating: boolean;
  handleCreate: () => void;
  locations: Location[];
}) {
  const minDate = new Date().toISOString().split("T")[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Key className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base font-black uppercase tracking-tight">
                Generate New Key
              </DialogTitle>
              <DialogDescription className="text-xs font-medium mt-1">
                Configure access credentials for external integrations
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Separator className="bg-border/60" />

        <div className="space-y-6">
          {/* Label */}
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
              Key Label <span className="text-red-500">*</span>
            </Label>
            <Input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Production Integration"
              className="h-12 bg-muted/30 border-border/40 rounded-xl px-4 font-bold"
            />
          </div>

          {/* Scopes */}
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
              Scopes <span className="text-red-500">*</span>
            </Label>
            <div className="grid grid-cols-1 gap-2">
              {API_SCOPES.map((scope) => (
                <label
                  key={scope.value}
                  className={cn(
                    "flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all",
                    newScopes.includes(scope.value)
                      ? "bg-primary/5 border-primary/30"
                      : "bg-muted/20 border-border/40 hover:bg-muted/40"
                  )}
                >
                  <Checkbox
                    checked={newScopes.includes(scope.value)}
                    onCheckedChange={() => toggleScope(scope.value)}
                    className="mt-0.5"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-black uppercase tracking-tight">
                      {scope.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {scope.description}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Location */}
          {locations.length > 0 && (
            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                Location (Optional)
              </Label>
              <Select value={newLocationId} onValueChange={setNewLocationId}>
                <SelectTrigger className="h-12 w-full bg-muted/30 border-border/40 rounded-xl px-4 font-bold">
                  <SelectValue placeholder="Global (all locations)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">
                    <Globe className="h-3.5 w-3.5 mr-1.5 inline" />
                    Global
                  </SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      <MapPin className="h-3.5 w-3.5 mr-1.5 inline" />
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Expiry */}
          <div className="space-y-3">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
              Expiration
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "never", label: "Never" },
                  { value: "30", label: "30 Days" },
                  { value: "90", label: "90 Days" },
                  { value: "custom", label: "Custom Date" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setExpiryOption(opt.value)}
                  className={cn(
                    "p-3 rounded-xl border text-xs font-black uppercase tracking-widest transition-all",
                    expiryOption === opt.value
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-muted/20 border-border/40 text-muted-foreground hover:bg-muted/40"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {expiryOption === "custom" && (
              <Input
                type="date"
                value={customExpiry}
                min={minDate}
                onChange={(e) => setCustomExpiry(e.target.value)}
                className="h-12 bg-muted/30 border-border/40 rounded-xl px-4 font-bold animate-in fade-in slide-in-from-top-2 duration-300"
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <DialogClose
            render={
              <Button
                variant="outline"
                className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px]"
              />
            }
          >
            Cancel
          </DialogClose>
          <Button
            onClick={handleCreate}
            disabled={creating || !newLabel.trim() || newScopes.length === 0}
            className="rounded-xl h-10 px-6 font-black uppercase tracking-widest text-[11px] gap-2"
          >
            {creating ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Key className="h-3 w-3" />
                Generate Key
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
