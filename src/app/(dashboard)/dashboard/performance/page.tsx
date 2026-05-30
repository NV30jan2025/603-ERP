"use client";

import { useSession } from "@/components/auth-provider";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/auth/permissions";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { getPerformanceReviews, getPerformanceGoals, getPerformanceStats, createPerformanceReview, createPerformanceGoal, finalizeReview } from "@/app/actions/performance";
import { toast } from "sonner";
import type { UserRole } from "@/types";
import {
  Star, Target, TrendingUp, Award, Plus, Clock, User,
  CheckCircle2, FileText, ChevronRight, BarChart3,
} from "lucide-react";

const STATUS_MAP: Record<string, { color: string; label: string }> = {
  draft: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20", label: "Draft" },
  submitted: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Submitted" },
  in_review: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", label: "In Review" },
  finalized: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", label: "Finalized" },
  active: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Active" },
  completed: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", label: "Completed" },
  cancelled: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20", label: "Cancelled" },
};

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn("h-4 w-4", i < rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20")} />
      ))}
    </div>
  );
}

export default function PerformancePage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [reviews, setReviews] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showNewReview, setShowNewReview] = useState(false);
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [reviewForm, setReviewForm] = useState({ employee_user_id: "", review_period: "", review_type: "quarterly", overall_rating: 3, strengths: "", improvements: "", reviewer_comments: "" });
  const [goalForm, setGoalForm] = useState({ user_id: "", title: "", description: "", target_date: "", priority: "medium" });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [rev, gol, st] = await Promise.all([getPerformanceReviews(), getPerformanceGoals(), getPerformanceStats()]);
      setReviews(rev); setGoals(gol); setStats(st);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCreateReview() {
    try {
      await createPerformanceReview(reviewForm);
      toast.success("Review created!"); setShowNewReview(false); loadData();
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleCreateGoal() {
    try {
      await createPerformanceGoal({ ...goalForm, user_id: goalForm.user_id || session?.user?.id || "" });
      toast.success("Goal created!"); setShowNewGoal(false); loadData();
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleFinalize(id: string) {
    try { await finalizeReview(id); toast.success("Review finalized!"); loadData(); }
    catch (e: any) { toast.error(e.message); }
  }

  return (
    <PermissionGate permission="performance:read" fallback={<AccessDenied />}>
      <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Header */}
      <div className="relative pt-4">
        <div className="absolute -top-20 -left-20 h-72 w-72 bg-amber-500/10 rounded-full blur-[100px] animate-pulse" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-500/20 flex items-center justify-center border border-amber-500/20">
                <Award className="h-5 w-5 text-amber-400" />
              </div>
              <Badge variant="outline" className="bg-amber-500/5 text-amber-400 border-amber-500/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">Performance Mgmt</Badge>
            </div>
            <h1 className="text-4xl md:text-5xl font-[1000] tracking-tighter">Performance</h1>
            <p className="text-muted-foreground/70 text-lg">Reviews, goals, and growth tracking</p>
          </div>
          {hasPermission(role, "performance:create") && (
            <div className="flex gap-3">
              <Dialog open={showNewReview} onOpenChange={setShowNewReview}>
                <DialogTrigger asChild><Button className="primary-gradient rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30"><FileText className="h-4 w-4" /> New Review</Button></DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader><DialogTitle>Create Performance Review</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-4">
                    <Input placeholder="Employee User ID" value={reviewForm.employee_user_id} onChange={e => setReviewForm({ ...reviewForm, employee_user_id: e.target.value })} />
                    <Input placeholder="Review Period (e.g. Q1 2026)" value={reviewForm.review_period} onChange={e => setReviewForm({ ...reviewForm, review_period: e.target.value })} />
                    <Select value={reviewForm.review_type} onValueChange={v => setReviewForm({ ...reviewForm, review_type: v ?? "quarterly" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annual">Annual</SelectItem>
                        <SelectItem value="probation">Probation</SelectItem>
                        <SelectItem value="project">Project-based</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-muted-foreground">Overall Rating: {reviewForm.overall_rating}/5</label>
                      <input type="range" min={1} max={5} value={reviewForm.overall_rating} onChange={e => setReviewForm({ ...reviewForm, overall_rating: Number(e.target.value) })} className="w-full accent-amber-500" />
                    </div>
                    <Textarea placeholder="Strengths..." value={reviewForm.strengths} onChange={e => setReviewForm({ ...reviewForm, strengths: e.target.value })} />
                    <Textarea placeholder="Areas for improvement..." value={reviewForm.improvements} onChange={e => setReviewForm({ ...reviewForm, improvements: e.target.value })} />
                    <Button onClick={handleCreateReview} className="w-full primary-gradient rounded-xl font-bold">Create Review</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog open={showNewGoal} onOpenChange={setShowNewGoal}>
                <DialogTrigger asChild><Button variant="outline" className="rounded-2xl gap-2 font-bold glass"><Target className="h-4 w-4" /> New Goal</Button></DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader><DialogTitle>Create Performance Goal</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-4">
                    <Input placeholder="Goal title" value={goalForm.title} onChange={e => setGoalForm({ ...goalForm, title: e.target.value })} />
                    <Textarea placeholder="Description..." value={goalForm.description} onChange={e => setGoalForm({ ...goalForm, description: e.target.value })} />
                    <Input type="date" value={goalForm.target_date} onChange={e => setGoalForm({ ...goalForm, target_date: e.target.value })} />
                    <Select value={goalForm.priority} onValueChange={v => setGoalForm({ ...goalForm, priority: v ?? "medium" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={handleCreateGoal} className="w-full primary-gradient rounded-xl font-bold">Create Goal</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: "Total Reviews", value: stats.totalReviews, icon: FileText, color: "bg-indigo-500/10 text-indigo-400" },
            { label: "Pending", value: stats.pendingReviews, icon: Clock, color: "bg-amber-500/10 text-amber-400" },
            { label: "Avg Rating", value: `${stats.averageRating}/5`, icon: Star, color: "bg-amber-500/10 text-amber-400" },
            { label: "Active Goals", value: stats.activeGoals, icon: Target, color: "bg-blue-500/10 text-blue-400" },
            { label: "Completed Goals", value: stats.completedGoals, icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card premium-border">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", s.color)}><s.icon className="h-5 w-5" /></div>
                <div><p className="text-2xl font-[1000] tracking-tight">{s.value}</p><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/50">{s.label}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="reviews" className="space-y-6">
        <TabsList className="glass rounded-2xl p-1.5">
          <TabsTrigger value="reviews" className="rounded-xl gap-2 font-bold"><FileText className="h-4 w-4" />Reviews</TabsTrigger>
          <TabsTrigger value="goals" className="rounded-xl gap-2 font-bold"><Target className="h-4 w-4" />Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="reviews" className="space-y-4">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />) :
            reviews.length === 0 ? (
              <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
                <Award className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-lg font-bold text-muted-foreground/40">No reviews yet</p>
              </CardContent></Card>
            ) : reviews.map(review => (
              <Card key={review.id} className="glass-card premium-border card-hover">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-3 flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-black tracking-tight">{review.employee?.full_name || "Employee"}</h3>
                        <Badge variant="outline" className="text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border-indigo-500/20">{review.review_period}</Badge>
                        <Badge variant="outline" className={cn("text-[10px] font-bold", STATUS_MAP[review.status]?.color)}>{STATUS_MAP[review.status]?.label}</Badge>
                      </div>
                      <div className="flex items-center gap-4">
                        {review.overall_rating && <RatingStars rating={review.overall_rating} />}
                        <span className="text-xs text-muted-foreground/50">{review.review_type}</span>
                      </div>
                      {review.reviewer_comments && <p className="text-sm text-muted-foreground/70 line-clamp-2">{review.reviewer_comments}</p>}
                      <div className="text-xs text-muted-foreground/50 flex items-center gap-2">
                        <User className="h-3 w-3" />Reviewed by {review.reviewer?.full_name || "N/A"}
                      </div>
                    </div>
                    {hasPermission(role, "performance:finalize") && review.status !== "finalized" && (
                      <Button size="sm" className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => handleFinalize(review.id)}>Finalize</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />) :
            goals.length === 0 ? (
              <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
                <Target className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-lg font-bold text-muted-foreground/40">No goals set</p>
              </CardContent></Card>
            ) : goals.map(goal => (
              <Card key={goal.id} className="glass-card premium-border card-hover">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", goal.status === "completed" ? "bg-emerald-500/10" : "bg-blue-500/10")}>
                    {goal.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Target className="h-5 w-5 text-blue-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold tracking-tight truncate">{goal.title}</h3>
                    <p className="text-xs text-muted-foreground/60 mt-1">{goal.description || "No description"}</p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground/40 font-medium uppercase tracking-wider">
                      {goal.target_date && <span>Due: {new Date(goal.target_date).toLocaleDateString()}</span>}
                      <span>·</span>
                      <span>{goal.progress}% progress</span>
                    </div>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px] font-bold", STATUS_MAP[goal.status]?.color)}>{STATUS_MAP[goal.status]?.label}</Badge>
                </CardContent>
              </Card>
            ))}
        </TabsContent>
      </Tabs>
      </div>
    </PermissionGate>
  );
}
