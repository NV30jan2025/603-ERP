"use client";

import { useEffect, useState } from "react";
import { getPayments } from "@/app/actions/payments";
import { PaymentPortal } from "@/components/dashboard/payments/payment-portal";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { LoadingTable } from "@/components/shared/loading-skeletons";
import { toast } from "sonner";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadPayments = async () => {
      try {
        const data = await getPayments();
        setPayments(data);
      } catch (error) {
        console.error("Failed to load payments:", error);
        toast.error("Failed to load payments data");
      } finally {
        setIsLoading(false);
      }
    };

    loadPayments();
  }, []);

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <PermissionGate permission="payments:read" fallback={<AccessDenied />}>
        {isLoading ? (
          <LoadingTable />
        ) : (
          <PaymentPortal initialPayments={payments} />
        )}
      </PermissionGate>
    </div>
  );
}
