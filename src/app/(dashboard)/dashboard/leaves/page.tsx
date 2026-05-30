"use client";

import { useEffect, useState, useCallback } from "react";
import { getLeaves } from "@/app/actions/hr";
import { LeaveManagement } from "@/components/dashboard/hr/leave-management";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useSession } from "@/components/auth-provider";
import { useRealtime } from "@/hooks/use-realtime";

export default function LeavesPage() {
  const { data: session } = useSession();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const leavesData = await getLeaves();
      setLeaves(leavesData);
    } catch (error) {
      console.error("Failed to load leaves:", error);
      toast.error("Failed to load leave data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, session]);

  useRealtime({
    table: "leave_requests",
    onData: () => loadData(),
  });

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <PermissionGate permission="leaves:read" fallback={<AccessDenied />}>
        {isLoading ? (
          <LeavesSkeleton />
        ) : (
          <LeaveManagement 
            initialLeaves={leaves} 
            onSuccess={loadData}
          />
        )}
      </PermissionGate>
    </div>
  );
}

function LeavesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-[200px]" />
          <Skeleton className="h-4 w-[300px]" />
        </div>
        <Skeleton className="h-10 w-[150px]" />
      </div>
      <Skeleton className="h-[400px] w-full rounded-xl" />
    </div>
  );
}
