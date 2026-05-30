"use client";

import { AuditLogViewer } from "@/components/dashboard/system/audit-log-viewer";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";

export default function AuditPage() {
  return (
    <PermissionGate permission="audit:read" fallback={<AccessDenied />}>
      <div className="max-w-[1600px] mx-auto pb-24">
        <AuditLogViewer />
      </div>
    </PermissionGate>
  );
}

