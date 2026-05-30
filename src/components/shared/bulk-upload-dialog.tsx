"use client";

import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, XCircle, Loader2, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BulkUploadDialogProps {
  title: string;
  description: string;
  onUpload: (file: File) => Promise<{ success: number; failed: number; errors?: string[]; created_users?: any[] }>;
  templateUrl?: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkUploadDialog({
  title,
  description,
  onUpload,
  templateUrl,
  isOpen,
  onOpenChange
}: BulkUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number; errors?: string[]; created_users?: any[] } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith(".csv") && !selectedFile.name.endsWith(".xlsx")) {
        toast.error("Please upload a CSV or Excel file");
        return;
      }
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setIsProcessing(true);
    try {
      // In a real app, we would parse CSV/Excel here
      // For now, we'll simulate the process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock data for simulation
      const res = await onUpload(file);
      setResult(res);
      
      if (res.failed === 0) {
        toast.success(`Successfully processed ${res.success} records`);
      } else {
        toast.warning(`Processed ${res.success} records, but ${res.failed} failed`);
      }
    } catch (error) {
      toast.error("Bulk upload failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] glass-card premium-border p-0 overflow-hidden">
        <DialogHeader className="p-8 border-b border-white/5 bg-white/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-12 w-12 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/20 shadow-xl shadow-primary/10">
              <FileSpreadsheet className="h-6 w-6 text-primary" />
            </div>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest">
              Batch Processor
            </Badge>
          </div>
          <DialogTitle className="text-2xl font-black uppercase tracking-tight">{title}</DialogTitle>
          <DialogDescription className="text-base font-medium text-muted-foreground/60">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="p-8 space-y-6">
          {!result ? (
            <div 
              className={`relative border-2 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center gap-4 transition-all ${file ? "border-primary/50 bg-primary/5" : "border-white/10 hover:border-primary/30 hover:bg-white/5"}`}
            >
              <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center shadow-inner pointer-events-none">
                <Upload className={`h-8 w-8 ${file ? "text-primary animate-bounce" : "text-muted-foreground"}`} />
              </div>
              <div className="text-center space-y-1 pointer-events-none">
                <p className="text-sm font-bold">{file ? file.name : "Select your batch file"}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                  {file ? `${(file.size / 1024).toFixed(1)} KB` : "CSV or XLSX formats supported"}
                </p>
              </div>
              <input 
                type="file" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                onChange={handleFileChange}
                accept=".csv, .xlsx"
              />
              {!file && (
                <Button variant="outline" size="sm" className="rounded-full px-6 font-black text-[10px] uppercase tracking-widest mt-2 border-white/10">
                  Browse Files
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <span className="text-2xl font-black text-emerald-500">{result.success}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Success</span>
                </div>
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex flex-col items-center gap-2">
                  <XCircle className="h-5 w-5 text-rose-500" />
                  <span className="text-2xl font-black text-rose-500">{result.failed}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Failed</span>
                </div>
              </div>
              
              {result.errors && result.errors.length > 0 && (
                <div className="bg-secondary/50 rounded-2xl p-4 max-h-[150px] overflow-y-auto">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">Error Log</p>
                  <ul className="space-y-2">
                    {result.errors.map((err, i) => (
                      <li key={i} className="text-xs font-medium text-rose-500 flex items-start gap-2">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.created_users && result.created_users.length > 0 && (
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary">Generated Credentials</p>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 text-[10px] font-bold uppercase tracking-widest text-primary hover:bg-primary/10"
                      onClick={() => {
                        const text = result.created_users!.map(u => `Email: ${u.email} | Password: ${u._original_password}`).join('\n');
                        navigator.clipboard.writeText(text);
                        toast.success("Credentials copied to clipboard");
                      }}
                    >
                      <Copy className="h-3 w-3 mr-1.5" />
                      Copy All
                    </Button>
                  </div>
                  <div className="max-h-[200px] overflow-y-auto rounded-lg border border-white/5 bg-black/20">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-white/5 text-muted-foreground sticky top-0">
                        <tr>
                          <th className="px-3 py-2 font-bold">Email</th>
                          <th className="px-3 py-2 font-bold">Password</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {result.created_users.map((u, i) => (
                          <tr key={i} className="hover:bg-white/5 transition-colors">
                            <td className="px-3 py-2 font-medium">{u.email}</td>
                            <td className="px-3 py-2 font-mono text-muted-foreground">{u._original_password}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {templateUrl && !result && (
            <div className="flex justify-center">
              <a 
                href={templateUrl} 
                download 
                className={cn(
                  buttonVariants({ variant: "link" }), 
                  "text-[10px] font-black uppercase tracking-widest text-primary h-auto p-0"
                )}
              >
                Download CSV Template
              </a>
            </div>
          )}
        </div>

        <DialogFooter className="p-8 bg-secondary/30 border-t border-white/5 gap-3">
          {result ? (
            <Button 
              className="w-full h-12 rounded-2xl font-black text-xs uppercase tracking-widest"
              onClick={() => {
                setFile(null);
                setResult(null);
              }}
            >
              Start New Upload
            </Button>
          ) : (
            <>
              <Button 
                variant="ghost" 
                className="flex-1 h-12 rounded-2xl font-black text-xs uppercase tracking-widest border border-white/5 hover:bg-white/5"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 h-12 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20"
                disabled={!file || isProcessing}
                onClick={handleUpload}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Execute Upload"
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
