import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import { useSession } from "@/components/auth-provider";
import { Loader2 } from "lucide-react";

// Layouts
import DashboardLayout from "@/app/(dashboard)/layout";
import AuthLayout from "@/app/(auth)/layout";

// Pages
import LoginPage from "@/app/(auth)/login/page";
import DashboardPage from "@/app/(dashboard)/dashboard/page";
import AttendancePage from "@/app/(dashboard)/dashboard/attendance/page";
import ReportsPage from "@/app/(dashboard)/dashboard/reports/page";
import TasksPage from "@/app/(dashboard)/dashboard/tasks/page";
import AssetsPage from "@/app/(dashboard)/dashboard/assets/page";
import LocationsPage from "@/app/(dashboard)/dashboard/locations/page";
import EmployeesPage from "@/app/(dashboard)/dashboard/employees/page";
import ClientsPage from "@/app/(dashboard)/dashboard/clients/page";
import UsersPage from "@/app/(dashboard)/dashboard/users/page";
import AuditPage from "@/app/(dashboard)/dashboard/audit/page";
import InvoicesPage from "@/app/(dashboard)/dashboard/invoices/page";

import SettingsPage from "@/app/(dashboard)/dashboard/settings/page";
import PaymentsPage from "@/app/(dashboard)/dashboard/payments/page";
import ApprovalsPage from "@/app/(dashboard)/dashboard/approvals/page";
import LeavesPage from "@/app/(dashboard)/dashboard/leaves/page";
import CommunicationsPage from "@/app/(dashboard)/dashboard/communications/page";
import AnalyticsPage from "@/app/(dashboard)/dashboard/analytics/page";
import EscalationsPage from "@/app/(dashboard)/dashboard/escalations/page";
import PerformancePage from "@/app/(dashboard)/dashboard/performance/page";
import PayrollPage from "@/app/(dashboard)/dashboard/payroll/page";
import VoiceCommandCenterPage from "@/app/(dashboard)/dashboard/voice-assistant/page";
import ResetPasswordPage from "@/app/(auth)/reset-password/page";
import YoccPage from "@/app/(dashboard)/dashboard/yocc/page";

// Protected Route Wrapper
function ProtectedRoute() {
  const { status, data: session } = useSession();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a0a0a]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground animate-pulse font-medium tracking-wider uppercase">Initializing Workspace...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Mandatory password reset redirection
  if (session?.user?.forcePasswordReset && location.pathname !== "/reset-password") {
    return <Navigate to="/reset-password" replace />;
  }

  // If password reset is done, don't allow back to reset page
  if (!session?.user?.forcePasswordReset && location.pathname === "/reset-password") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

// Public Route Wrapper (e.g. login)
function PublicRoute() {
  const { status, data: session } = useSession();

  if (status === "loading") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a0a0a]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (status === "authenticated") {
    if (session?.user?.forcePasswordReset) {
      return <Navigate to="/reset-password" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Providers>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout><Outlet /></AuthLayout>}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
          </Route>

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={<DashboardLayout children={<Outlet />} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard/attendance" element={
                <div id="attendance-route-wrapper">
                  <AttendancePage />
                </div>
              } />
              <Route path="/attendance" element={<Navigate to="/dashboard/attendance" replace />} />
              <Route path="/dashboard/reports" element={<ReportsPage />} />
              <Route path="/dashboard/tasks" element={<TasksPage />} />
              <Route path="/dashboard/assets" element={<AssetsPage />} />
              <Route path="/dashboard/locations" element={<LocationsPage />} />
              <Route path="/dashboard/employees" element={<EmployeesPage />} />
              <Route path="/dashboard/clients" element={<ClientsPage />} />
              <Route path="/dashboard/users" element={<UsersPage />} />
              <Route path="/dashboard/audit" element={<AuditPage />} />
              <Route path="/dashboard/payments" element={<PaymentsPage />} />
              <Route path="/dashboard/invoices" element={<InvoicesPage />} />
              <Route path="/dashboard/approvals" element={<ApprovalsPage />} />
              <Route path="/dashboard/leaves" element={<LeavesPage />} />

              <Route path="/dashboard/settings" element={<SettingsPage />} />
              {/* Phase 5: Enterprise Operations */}
              <Route path="/dashboard/communications" element={<CommunicationsPage />} />
              <Route path="/dashboard/analytics" element={<AnalyticsPage />} />
              <Route path="/dashboard/escalations" element={<EscalationsPage />} />
              <Route path="/dashboard/payroll" element={<PayrollPage />} />
              <Route path="/dashboard/performance" element={<PerformancePage />} />
              {/* Phase 7: AI Voice Assistant */}
              <Route path="/dashboard/voice-assistant" element={<VoiceCommandCenterPage />} />
              <Route path="/dashboard/yocc" element={<YoccPage />} />
            </Route>
          </Route>

          {/* Fallbacks */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Providers>
      <Toaster />
    </BrowserRouter>
  );
}
