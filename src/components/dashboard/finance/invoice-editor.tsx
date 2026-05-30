"use client";

import { useState } from "react";
import { 
  Save, 
  X,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateInvoice } from "@/app/actions/payments";
import { toast } from "sonner";

interface InvoiceEditorProps {
  invoice: any;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function InvoiceEditor({ invoice, isOpen, onOpenChange, onSuccess }: InvoiceEditorProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!invoice) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const formData = new FormData(e.currentTarget);
      const data = {
        amount: parseFloat(formData.get("amount") as string),
        tax_amount: parseFloat(formData.get("tax_amount") as string) || 0,
        total_amount: parseFloat(formData.get("amount") as string) + (parseFloat(formData.get("tax_amount") as string) || 0),
        currency: formData.get("currency") as string,
        issue_date: formData.get("issue_date") as string,
        due_date: formData.get("due_date") as string,
        description: formData.get("description") as string,
        notes: formData.get("notes") as string,
        status: formData.get("status") as string,
        template_style: formData.get("template_style") as string,
      };

      await updateInvoice(invoice.id, data);
      toast.success("Invoice updated successfully");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to update invoice");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Invoice: <span className="font-mono text-primary">{invoice.invoice_number}</span>
          </DialogTitle>
          <DialogDescription>
            Modify invoice details. Only administrators can perform this action.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select name="status" defaultValue={invoice.status}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select name="currency" defaultValue={invoice.currency || "INR"}>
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
          <div className="space-y-2">
            <Label htmlFor="template_style">Invoice Template Style</Label>
            <Select name="template_style" defaultValue={invoice.template_style || "classic"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">Classic (Standard Corporate)</SelectItem>
                <SelectItem value="modern">Modern (Sleek & Minimalist)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Base Amount</Label>
              <Input 
                id="amount" 
                name="amount" 
                type="number" 
                step="0.01" 
                defaultValue={invoice.amount} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax_amount">Tax Amount</Label>
              <Input 
                id="tax_amount" 
                name="tax_amount" 
                type="number" 
                step="0.01" 
                defaultValue={invoice.tax_amount || 0} 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="issue_date">Issue Date</Label>
              <Input 
                id="issue_date" 
                name="issue_date" 
                type="date" 
                defaultValue={new Date(invoice.issue_date).toISOString().split('T')[0]} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="due_date">Due Date</Label>
              <Input 
                id="due_date" 
                name="due_date" 
                type="date" 
                defaultValue={new Date(invoice.due_date).toISOString().split('T')[0]} 
                required 
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              name="description" 
              defaultValue={invoice.description} 
              placeholder="What is this billing for?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Private Notes (Optional)</Label>
            <Textarea 
              id="notes" 
              name="notes" 
              defaultValue={invoice.notes} 
              placeholder="Internal reminders or notes..."
            />
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-3 text-amber-800 text-xs">
            <AlertCircle className="size-4 shrink-0" />
            <p>Editing an invoice will not automatically notify the client. Use "Send Reminder" if you need to alert them of changes.</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
