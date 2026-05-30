"use client";

import { useState, useRef, useEffect } from "react";
import { 
  Download, 
  Printer, 
  Share2, 
  Check, 
  X,
  Palette
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface InvoicePreviewProps {
  invoice: any;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InvoicePreview({ invoice, isOpen, onOpenChange }: InvoicePreviewProps) {
  const [style, setStyle] = useState<"modern" | "classic">(invoice?.template_style || "classic");
  const invoiceRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (invoice?.template_style) {
      setStyle(invoice.template_style);
    }
  }, [invoice?.id, invoice?.template_style]);

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // In a real production app, we might use jspdf/html2canvas
    // For now, we'll use the browser's print-to-PDF capability which is more reliable for layouts
    window.print();
  };

  const amountFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: invoice.currency || 'INR',
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-none shadow-2xl bg-white">
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #invoice-print-area, #invoice-print-area * {
              visibility: visible;
            }
            #invoice-print-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 0 !important;
              margin: 0 !important;
            }
            .no-print {
              display: none !important;
            }
            @page {
              size: auto;
              margin: 0mm;
            }
          }
        `}</style>
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b p-4 flex justify-between items-center no-print">
          <div className="flex items-center gap-4">
            <DialogTitle className="text-xl font-bold">Invoice Preview</DialogTitle>
            <div className="flex bg-slate-100 rounded-lg p-1">
              <Button 
                variant={style === "modern" ? "secondary" : "ghost"} 
                size="sm" 
                onClick={() => setStyle("modern")}
                className={cn("h-8 text-xs gap-1", style === "modern" && "bg-white shadow-sm")}
              >
                <Palette className="size-3" /> Modern
              </Button>
              <Button 
                variant={style === "classic" ? "secondary" : "ghost"} 
                size="sm" 
                onClick={() => setStyle("classic")}
                className={cn("h-8 text-xs gap-1", style === "classic" && "bg-white shadow-sm")}
              >
                <Palette className="size-3" /> Classic
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="no-print">
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
            <Button size="sm" onClick={handleDownload} className="no-print bg-indigo-600 hover:bg-indigo-700">
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
          </div>
        </div>

        <div className="p-12 bg-white text-slate-900 min-h-[1000px] relative" id="invoice-print-area" ref={invoiceRef}>
          {/* Subtle Watermark for Premium Look */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none overflow-hidden">
            <div className="text-[200px] font-black rotate-[-35deg] whitespace-nowrap">
              WORKVED PORTAL
            </div>
          </div>
          
          {style === "modern" ? (
            <ModernTemplate invoice={invoice} formatter={amountFormatter} />
          ) : (
            <ClassicTemplate invoice={invoice} formatter={amountFormatter} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ModernTemplate({ invoice, formatter }: { invoice: any, formatter: Intl.NumberFormat }) {
  return (
    <div className="font-sans relative z-10">
      {/* Header with geometric accent */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -mr-32 -mt-32 no-print" />
      
      <div className="flex justify-between items-start mb-16 relative">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-xl overflow-hidden shadow-lg shadow-indigo-200">
              <img src="/workved-logo.webp" alt="Workved Logo" className="h-full w-full object-cover" />
            </div>
            <div className="font-bold text-2xl tracking-tight text-slate-800">
              WORKVED PORTAL
            </div>
          </div>
          <div>
            <h1 className="text-6xl font-black text-slate-900 tracking-tighter mb-2 uppercase">Invoice</h1>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold text-slate-500 uppercase tracking-widest">Number</span>
              <p className="text-slate-900 font-mono font-bold">{invoice.invoice_number}</p>
            </div>
          </div>
        </div>
        <div className="text-right space-y-2 pt-2">
          <div className="space-y-1">
            <p className="font-black text-slate-900 uppercase tracking-wider">Workved Portal Pvt Ltd</p>
            <p className="text-slate-500 text-sm font-medium">Sun Mill Compound, Lower Parel</p>
            <p className="text-slate-500 text-sm font-medium">Mumbai, Maharashtra 400013</p>
          </div>
          <div className="pt-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tax Information</p>
            <p className="text-sm font-bold text-slate-700">GSTIN: 27AABCC1234D1Z5</p>
            <p className="text-sm font-bold text-slate-700">PAN: AABCC1234D</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-8 mb-16">
        <div className="col-span-2 bg-slate-50/50 p-8 rounded-3xl border border-slate-100">
          <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-4">Billed To</h3>
          <p className="font-black text-2xl text-slate-900 mb-2">{invoice.client?.company_name || invoice.user?.full_name}</p>
          <div className="space-y-1 max-w-md">
            <p className="text-slate-600 text-sm leading-relaxed">{invoice.client?.address || "No address provided"}</p>
            <div className="flex flex-wrap gap-4 pt-2">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Email: <span className="text-slate-900 lowercase">{invoice.client?.email || invoice.user?.email}</span></p>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Phone: <span className="text-slate-900">{invoice.client?.phone || "N/A"}</span></p>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-between p-2">
          <div className="space-y-4">
            <div>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Date Issued</h3>
              <p className="font-bold text-slate-900">{format(new Date(invoice.issue_date), "MMMM dd, yyyy")}</p>
            </div>
            <div>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Payment Due</h3>
              <p className="font-bold text-indigo-600">{format(new Date(invoice.due_date), "MMMM dd, yyyy")}</p>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Status</h3>
            <div className={cn(
              "inline-flex items-center px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-sm",
              invoice.status === 'paid' ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
            )}>
              {invoice.status}
            </div>
          </div>
        </div>
      </div>

      <div className="mb-16">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-slate-900">
              <th className="text-left py-4 font-black text-slate-900 uppercase tracking-widest text-xs">Description</th>
              <th className="text-right py-4 font-black text-slate-900 uppercase tracking-widest text-xs">Qty</th>
              <th className="text-right py-4 font-black text-slate-900 uppercase tracking-widest text-xs">Rate</th>
              <th className="text-right py-4 font-black text-slate-900 uppercase tracking-widest text-xs">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="py-8 pr-8">
                <p className="font-bold text-lg text-slate-900">{invoice.description || "Premium Workspace Services"}</p>
                {invoice.period_start && (
                  <p className="text-xs font-medium text-slate-400 mt-2 flex items-center gap-1">
                    <span className="size-1 bg-indigo-400 rounded-full" />
                    Billing Cycle: {format(new Date(invoice.period_start), "MMM d")} - {format(new Date(invoice.period_end), "MMM d, yyyy")}
                  </p>
                )}
                {invoice.notes && (
                  <p className="text-xs text-slate-400 mt-3 italic leading-relaxed">
                    Note: {invoice.notes}
                  </p>
                )}
              </td>
              <td className="text-right py-8 font-bold text-slate-600">1</td>
              <td className="text-right py-8 font-bold text-slate-600">{formatter.format(invoice.amount)}</td>
              <td className="text-right py-8 font-black text-slate-900 text-lg">
                {formatter.format(invoice.amount)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex justify-end mb-24">
        <div className="w-96 space-y-4">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-widest">Subtotal</span>
            <span className="font-bold text-slate-900">{formatter.format(invoice.amount)}</span>
          </div>
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-widest">Tax (GST 18%)</span>
            <span className="font-bold text-slate-900">{formatter.format(invoice.tax_amount || 0)}</span>
          </div>
          <div className="pt-6 border-t-4 border-slate-900">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] block">Grand Total</span>
                <span className="text-4xl font-black text-slate-900 tracking-tighter">Amount Due</span>
              </div>
              <span className="text-5xl font-black text-indigo-600 tracking-tighter">{formatter.format(invoice.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-12 pt-12 border-t border-slate-100">
        <div className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-2xl space-y-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Details (Bank Transfer)</h4>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Bank Name</p>
                <p className="text-sm font-bold text-slate-800">HDFC BANK LTD</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">IFSC Code</p>
                <p className="text-sm font-bold text-slate-800">HDFC0000123</p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Account Number</p>
                <p className="text-sm font-bold text-slate-800 tracking-wider">50200012345678</p>
              </div>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 leading-relaxed font-medium uppercase tracking-wider">
            Terms: Please make payment within the due date to avoid late fees. 
            All disputes are subject to Mumbai jurisdiction.
          </div>
        </div>
        <div className="flex flex-col items-end justify-between">
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-6">Authorized Signatory</p>
            <div className="relative">
              <div className="h-16 w-48 border-b border-slate-200 mb-2 flex items-center justify-center">
                {/* Visual signature placeholder */}
                <svg width="120" height="40" viewBox="0 0 120 40" className="text-indigo-600/30 opacity-60">
                  <path d="M10,30 Q30,10 50,30 T90,10 T110,30" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <p className="text-xs font-bold text-slate-900">Operations Lead</p>
              <p className="text-[10px] text-slate-400 font-medium">Workved Portal</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClassicTemplate({ invoice, formatter }: { invoice: any, formatter: Intl.NumberFormat }) {
  return (
    <div className="font-serif">
      <div className="text-center border-b-2 border-double border-slate-300 pb-8 mb-8">
        <h2 className="text-3xl font-bold uppercase tracking-widest mb-2">Workved Portal</h2>
        <p className="text-sm italic">Premium Workspace Solutions & Strategic Operations</p>
        <p className="text-xs mt-2 text-slate-500 uppercase tracking-tighter">
          Sun Mill Compound, Lower Parel, Mumbai | Contact: +91 98765 43210
        </p>
      </div>

      <div className="flex justify-between mb-12">
        <div className="w-1/2">
          <h3 className="font-bold border-b border-slate-300 mb-2 pb-1 text-xs uppercase tracking-widest">Client Particulars</h3>
          <p className="font-bold">{invoice.client?.company_name}</p>
          <p className="text-sm text-slate-600 leading-relaxed max-w-[250px]">{invoice.client?.address}</p>
          <p className="text-sm text-slate-600 mt-2">{invoice.client?.phone}</p>
        </div>
        <div className="text-right">
          <div className="inline-block border border-slate-300 p-4 rounded bg-slate-50">
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-left text-xs uppercase font-bold">
              <span className="text-slate-500">Invoice Number</span>
              <span className="text-right">{invoice.invoice_number}</span>
              <span className="text-slate-500">Dated</span>
              <span className="text-right">{format(new Date(invoice.issue_date), "dd-MM-yyyy")}</span>
              <span className="text-slate-500">Due On</span>
              <span className="text-right">{format(new Date(invoice.due_date), "dd-MM-yyyy")}</span>
            </div>
          </div>
        </div>
      </div>

      <table className="w-full mb-8 border border-slate-300">
        <thead className="bg-slate-100">
          <tr>
            <th className="border border-slate-300 px-4 py-2 text-left text-xs uppercase tracking-wider">Sr. No</th>
            <th className="border border-slate-300 px-4 py-2 text-left text-xs uppercase tracking-wider">Description of Service</th>
            <th className="border border-slate-300 px-4 py-2 text-right text-xs uppercase tracking-wider">Rate</th>
            <th className="border border-slate-300 px-4 py-2 text-right text-xs uppercase tracking-wider">Amount</th>
          </tr>
        </thead>
        <tbody className="min-h-[300px]">
          <tr>
            <td className="border border-slate-300 px-4 py-4 text-center align-top text-sm">1</td>
            <td className="border border-slate-300 px-4 py-4 align-top">
              <p className="font-bold mb-2">{invoice.description || "Workspace Management Services"}</p>
              {invoice.period_start && (
                <p className="text-xs italic text-slate-500">
                  For period starting from {format(new Date(invoice.period_start), "MMM d, yyyy")} to {format(new Date(invoice.period_end), "MMM d, yyyy")}
                </p>
              )}
              {invoice.notes && <p className="text-xs mt-4 border-t pt-2 text-slate-400">{invoice.notes}</p>}
            </td>
            <td className="border border-slate-300 px-4 py-4 text-right align-top text-sm">{formatter.format(invoice.amount)}</td>
            <td className="border border-slate-300 px-4 py-4 text-right align-top text-sm">{formatter.format(invoice.amount)}</td>
          </tr>
          {/* Fill space */}
          <tr>
            <td className="border-x border-slate-300 h-32"></td>
            <td className="border-x border-slate-300 h-32"></td>
            <td className="border-x border-slate-300 h-32"></td>
            <td className="border-x border-slate-300 h-32"></td>
          </tr>
        </tbody>
        <tfoot className="font-bold">
          <tr>
            <td colSpan={3} className="border border-slate-300 px-4 py-2 text-right text-xs uppercase">Subtotal</td>
            <td className="border border-slate-300 px-4 py-2 text-right">{formatter.format(invoice.amount)}</td>
          </tr>
          <tr>
            <td colSpan={3} className="border border-slate-300 px-4 py-2 text-right text-xs uppercase">IGST @ 18%</td>
            <td className="border border-slate-300 px-4 py-2 text-right">{formatter.format(invoice.tax_amount || 0)}</td>
          </tr>
          <tr className="bg-slate-100 text-lg">
            <td colSpan={3} className="border border-slate-300 px-4 py-3 text-right text-xs uppercase font-black">Grand Total</td>
            <td className="border border-slate-300 px-4 py-3 text-right font-black">{formatter.format(invoice.total_amount)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="flex justify-between items-end mt-12">
        <div className="w-2/3 text-[10px] uppercase text-slate-400 space-y-1">
          <p className="font-bold text-slate-600 border-b border-slate-200 inline-block mb-1">Terms & Conditions</p>
          <ol className="list-decimal pl-4">
            <li>Payments are due within 7 days of invoice date.</li>
            <li>Interest @ 2% per month will be charged for delayed payments.</li>
            <li>Subject to Mumbai Jurisdiction.</li>
          </ol>
        </div>
        <div className="text-center">
          <div className="border-b-2 border-slate-300 w-48 mb-2"></div>
          <p className="text-[10px] uppercase tracking-widest font-bold">Authorized Signatory</p>
          <p className="text-[8px] text-slate-400 mt-1">This is a computer generated document.</p>
        </div>
      </div>
    </div>
  );
}
