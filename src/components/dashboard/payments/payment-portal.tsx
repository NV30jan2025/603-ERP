"use client";

import { useState } from "react";
import { 
  Plus, 
  FileUp, 
  CheckCircle, 
  XCircle, 
  Eye, 
  MoreHorizontal,
  FileText,
  Calendar,
  AlertCircle,
  BellRing
} from "lucide-react";
import { format } from "date-fns";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { uploadReceipt, verifyPayment, createPayment, sendPaymentReminder } from "@/app/actions/payments";

import { getClients } from "@/app/actions/clients";
import { PermissionGate } from "@/components/shared/permission-gate";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PaymentPortalProps {
  initialPayments: any[];
}

export function PaymentPortal({ initialPayments }: PaymentPortalProps) {
  const [payments, setPayments] = useState(initialPayments);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [verificationStatus, setVerificationStatus] = useState<"verified" | "rejected">("verified");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { can, role } = usePermission();

  const fetchClients = async () => {
    const data = await getClients();
    setClients(data);
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      await uploadReceipt(formData);
      toast.success("Receipt uploaded successfully");
      setIsUploadOpen(false);
      // Refresh local state or revalidate would happen via Server Actions + revalidatePath
      // But for better UX we might want to refresh data here
    } catch (error: any) {
      toast.error(error.message || "Failed to upload receipt");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async () => {
    if (!selectedPayment) return;
    setIsSubmitting(true);
    
    try {
      await verifyPayment(selectedPayment.id, verificationStatus, reason);
      toast.success(`Payment ${verificationStatus} successfully`);
      setIsVerifyOpen(false);
      setReason("");
    } catch (error: any) {
      toast.error(error.message || "Failed to verify payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      await createPayment(formData);
      toast.success("Payment recorded successfully");
      setIsCreateOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{format(new Date(row.original.created_at), "MMM d, yyyy")}</span>
          <span className="text-xs text-muted-foreground">{format(new Date(row.original.created_at), "HH:mm")}</span>
        </div>
      ),
    },
    {
      accessorKey: "client.company_name",
      header: "Client",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.user?.full_name || "Self"}</span>
          <span className="text-xs text-muted-foreground">{row.original.client?.company_name}</span>
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="font-bold text-primary">
          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: row.original.currency }).format(row.original.amount)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} dot />,
    },
    {
      accessorKey: "payment_method",
      header: "Method",
      cell: ({ row }) => <span className="capitalize text-sm">{row.original.payment_method?.replace('_', ' ')}</span>,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const payment = row.original;
        const hasReceipt = payment.receipts && payment.receipts.length > 0;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => {
                // View details logic
              }}>
                <Eye className="mr-2 h-4 w-4" /> View Details
              </DropdownMenuItem>
              
              {role === "client" && payment.status === "pending" && (
                <DropdownMenuItem onClick={() => {
                  setSelectedPayment(payment);
                  setIsUploadOpen(true);
                }}>
                  <FileUp className="mr-2 h-4 w-4" /> Upload Receipt
                </DropdownMenuItem>
              )}

              <PermissionGate permission="payments:approve">
                {payment.status === "pending" && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      className="text-emerald-600 focus:text-emerald-700"
                      onClick={() => {
                        setSelectedPayment(payment);
                        setVerificationStatus("verified");
                        setIsVerifyOpen(true);
                      }}
                    >
                      <CheckCircle className="mr-2 h-4 w-4" /> Approve
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-destructive focus:text-destructive"
                      onClick={() => {
                        setSelectedPayment(payment);
                        setVerificationStatus("rejected");
                        setIsVerifyOpen(true);
                      }}
                    >
                      <XCircle className="mr-2 h-4 w-4" /> Reject
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={async () => {
                      try {
                        await sendPaymentReminder(payment.id);
                        toast.success("Reminder sent to client");
                      } catch (err: any) {
                        toast.error(err.message || "Failed to send reminder");
                      }
                    }}>
                      <BellRing className="mr-2 h-4 w-4" /> Send Reminder
                    </DropdownMenuItem>
                  </>
                )}
              </PermissionGate>

              {hasReceipt && (
                <>
                  <DropdownMenuItem onClick={() => window.open(payment.receipts![0].file_url, "_blank")}>
                    <FileText className="mr-2 h-4 w-4" /> View Receipt
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Payments</h2>
          <p className="text-muted-foreground">Manage client payments and verifications.</p>
        </div>
        <PermissionGate anyPermission={["payments:create"]}>
          <Button 
            className="bg-primary hover:bg-primary/90 shadow-md transition-all"
            onClick={() => {
              fetchClients();
              setIsCreateOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" /> New Payment
          </Button>
        </PermissionGate>
      </div>

      <DataTable 
        columns={columns} 
        data={payments} 
        searchKey="status" 
        searchPlaceholder="Filter by status..."
      />

      {/* Upload Receipt Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Upload Payment Receipt</DialogTitle>
            <DialogDescription>
              Upload a screenshot or PDF of your payment confirmation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpload}>
            <input type="hidden" name="paymentId" value={selectedPayment?.id || ""} />
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="file">Receipt File</Label>
                <Input id="file" name="file" type="file" accept="image/*,.pdf" required className="cursor-pointer" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Uploading..." : "Upload Receipt"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Verification Dialog */}
      <Dialog open={isVerifyOpen} onOpenChange={setIsVerifyOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{verificationStatus === "verified" ? "Approve Payment" : "Reject Payment"}</DialogTitle>
            <DialogDescription>
              {verificationStatus === "verified" 
                ? "Confirm that the payment has been received in the bank account." 
                : "Provide a reason for rejecting this payment."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg border border-border/40">
              <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Calendar className="size-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{selectedPayment?.client?.name || "Direct Payment"}</span>
                <span className="text-xs text-muted-foreground">
                  {selectedPayment ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: selectedPayment.currency }).format(selectedPayment.amount) : ""}
                </span>
              </div>
            </div>
            {verificationStatus === "rejected" && (
              <div className="grid gap-2">
                <Label htmlFor="reason">Reason for Rejection</Label>
                <Textarea 
                  id="reason" 
                  placeholder="e.g., Reference number doesn't match" 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVerifyOpen(false)}>Cancel</Button>
            <Button 
              variant={verificationStatus === "verified" ? "default" : "destructive"}
              onClick={handleVerify}
              disabled={isSubmitting || (verificationStatus === "rejected" && !reason)}
            >
              {isSubmitting ? "Processing..." : (verificationStatus === "verified" ? "Verify & Approve" : "Reject Payment")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Payment Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Record New Payment</DialogTitle>
            <DialogDescription>
              Manually record a payment received from a client.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePayment}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="client_id">Client</Label>
                  <Select name="client_id" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.company_name || client.users?.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="payment_date">Payment Date</Label>
                  <Input id="payment_date" name="payment_date" type="date" required defaultValue={new Date().toISOString().split('T')[0]} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" name="amount" type="number" step="0.01" required placeholder="0.00" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select name="currency" defaultValue="INR">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="payment_method">Payment Method</Label>
                <Select name="payment_method" required defaultValue="bank_transfer">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="reference_number">Reference # (Optional)</Label>
                <Input id="reference_number" name="reference_number" placeholder="Transaction ID, Cheque #, etc." />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea id="description" name="description" placeholder="Additional details..." />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="receipt">Payment Receipt (Optional)</Label>
                <Input id="receipt" name="receipt" type="file" accept="image/*,.pdf" className="cursor-pointer" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Recording..." : "Record Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
