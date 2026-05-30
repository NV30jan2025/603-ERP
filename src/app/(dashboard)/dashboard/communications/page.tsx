"use client";

import { useSession } from "@/components/auth-provider";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { hasPermission } from "@/lib/auth/permissions";
import { getAnnouncements, createAnnouncement, getDiscussionThreads, createDiscussionThread } from "@/app/actions/communications";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";
import {
  Megaphone, MessageSquare, Plus, Pin, Clock, User, AlertTriangle,
  Sparkles, ChevronRight, Bell, Hash,
} from "lucide-react";

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  low: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20", label: "Low" },
  normal: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Normal" },
  high: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", label: "High" },
  urgent: { color: "bg-rose-500/10 text-rose-400 border-rose-500/20", label: "Urgent" },
};

const CATEGORY_ICONS: Record<string, string> = {
  general: "📢", policy: "📋", event: "🎉", maintenance: "🔧", urgent: "🚨", celebration: "🎊",
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function CommunicationsPage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewAnnouncement, setShowNewAnnouncement] = useState(false);
  const [showNewThread, setShowNewThread] = useState(false);
  const [formData, setFormData] = useState({ title: "", content: "", priority: "normal", category: "general" });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [ann, thr] = await Promise.all([
        getAnnouncements({ limit: 20 }),
        getDiscussionThreads({ limit: 20 }),
      ]);
      setAnnouncements(ann);
      setThreads(thr);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAnnouncement() {
    try {
      await createAnnouncement(formData);
      toast.success("Announcement published!");
      setShowNewAnnouncement(false);
      setFormData({ title: "", content: "", priority: "normal", category: "general" });
      loadData();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  async function handleCreateThread() {
    try {
      await createDiscussionThread({ title: formData.title, content: formData.content, category: formData.category });
      toast.success("Discussion created!");
      setShowNewThread(false);
      setFormData({ title: "", content: "", priority: "normal", category: "general" });
      loadData();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Header */}
      <div className="relative pt-4">
        <div className="absolute -top-20 -left-20 h-72 w-72 bg-violet-500/10 rounded-full blur-[100px] animate-pulse" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-violet-500/20 flex items-center justify-center border border-violet-500/20">
                <Megaphone className="h-5 w-5 text-violet-400" />
              </div>
              <Badge variant="outline" className="bg-violet-500/5 text-violet-400 border-violet-500/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                Communications Hub
              </Badge>
            </div>
            <h1 className="text-4xl md:text-5xl font-[1000] tracking-tighter">Internal Comms</h1>
            <p className="text-muted-foreground/70 text-lg">Announcements, updates, and team discussions</p>
          </div>
          <div className="flex gap-3">
            {hasPermission(role, "communications:create") && (
              <>
                <Dialog open={showNewAnnouncement} onOpenChange={setShowNewAnnouncement}>
                  <DialogTrigger asChild>
                    <Button className="primary-gradient rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30">
                      <Bell className="h-4 w-4" /> New Announcement
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader><DialogTitle>Publish Announcement</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-4">
                      <Input placeholder="Announcement title..." value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                      <Textarea placeholder="Content..." rows={4} value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} />
                      <div className="grid grid-cols-2 gap-3">
                        <Select value={formData.priority} onValueChange={v => setFormData({ ...formData, priority: v ?? "normal" })}>
                          <SelectTrigger><SelectValue placeholder="Priority" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={formData.category} onValueChange={v => setFormData({ ...formData, category: v ?? "general" })}>
                          <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="policy">Policy</SelectItem>
                            <SelectItem value="event">Event</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                            <SelectItem value="celebration">Celebration</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={handleCreateAnnouncement} className="w-full primary-gradient rounded-xl font-bold">Publish</Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Dialog open={showNewThread} onOpenChange={setShowNewThread}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="rounded-2xl gap-2 font-bold glass">
                      <MessageSquare className="h-4 w-4" /> New Discussion
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader><DialogTitle>Start Discussion</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-4">
                      <Input placeholder="Discussion topic..." value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                      <Textarea placeholder="What's on your mind?" rows={4} value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} />
                      <Select value={formData.category} onValueChange={v => setFormData({ ...formData, category: v ?? "general" })}>
                        <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">General</SelectItem>
                          <SelectItem value="operations">Operations</SelectItem>
                          <SelectItem value="hr">HR</SelectItem>
                          <SelectItem value="technical">Technical</SelectItem>
                          <SelectItem value="feedback">Feedback</SelectItem>
                          <SelectItem value="ideas">Ideas</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button onClick={handleCreateThread} className="w-full primary-gradient rounded-xl font-bold">Create Thread</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="announcements" className="space-y-6">
        <TabsList className="glass rounded-2xl p-1.5">
          <TabsTrigger value="announcements" className="rounded-xl gap-2 font-bold"><Megaphone className="h-4 w-4" />Announcements</TabsTrigger>
          <TabsTrigger value="discussions" className="rounded-xl gap-2 font-bold"><MessageSquare className="h-4 w-4" />Discussions</TabsTrigger>
        </TabsList>

        <TabsContent value="announcements" className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
          ) : announcements.length === 0 ? (
            <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
              <Megaphone className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-lg font-bold text-muted-foreground/40">No announcements yet</p>
            </CardContent></Card>
          ) : (
            announcements.map((ann) => (
              <Card key={ann.id} className={cn("glass-card premium-border card-hover overflow-hidden group", ann.is_pinned && "border-l-4 border-l-primary")}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-lg">{CATEGORY_ICONS[ann.category] || "📢"}</span>
                        <h3 className="text-lg font-black tracking-tight">{ann.title}</h3>
                        {ann.is_pinned && <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold"><Pin className="h-3 w-3 mr-1" />Pinned</Badge>}
                        <Badge variant="outline" className={cn("text-[10px] font-bold", PRIORITY_CONFIG[ann.priority]?.color)}>
                          {PRIORITY_CONFIG[ann.priority]?.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground/80 leading-relaxed line-clamp-3">{ann.content}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground/50">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" />{ann.author?.full_name || "System"}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{timeAgo(ann.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="discussions" className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
          ) : threads.length === 0 ? (
            <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-lg font-bold text-muted-foreground/40">No discussions yet</p>
            </CardContent></Card>
          ) : (
            threads.map((thread) => (
              <Card key={thread.id} className="glass-card premium-border card-hover group cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                      <Hash className="h-5 w-5 text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold tracking-tight truncate">{thread.title}</h3>
                        {thread.is_pinned && <Pin className="h-3 w-3 text-primary flex-shrink-0" />}
                        {thread.is_resolved && <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]">Resolved</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground/60 line-clamp-1">{thread.content}</p>
                      <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground/40 font-medium uppercase tracking-wider">
                        <span>{thread.author?.full_name}</span>
                        <span>·</span>
                        <span>{thread.reply_count} replies</span>
                        <span>·</span>
                        <span>{timeAgo(thread.created_at)}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground/20 group-hover:text-primary transition-colors" />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
