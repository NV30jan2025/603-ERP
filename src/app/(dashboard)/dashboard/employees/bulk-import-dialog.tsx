"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Upload, FileDown, CheckCircle2, AlertCircle, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { bulkCreateUsers } from "@/app/actions/users";

export function BulkImportDialog({ onSuccess }: { onSuccess: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [results, setResults] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!file.name.endsWith('.csv')) {
      toast.error("Please select a valid CSV file");
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setResults(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setResults(null);

    try {
      const text = await selectedFile.text();
      const rows = text.split('\n').filter(row => row.trim());
      
      if (rows.length < 2) {
        throw new Error("File appears to be empty or missing headers");
      }

      const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
      const usersToCreate = [];

      for (let i = 1; i < rows.length; i++) {
        const columns = rows[i].split(',').map(col => col.trim());
        const userObj: any = {};
        
        headers.forEach((header, index) => {
          if (columns[index]) {
            userObj[header] = columns[index];
          }
        });

        usersToCreate.push(userObj);
      }

      const response = await bulkCreateUsers(usersToCreate);
      setResults(response);
      
      if (response.success > 0) {
        toast.success(`Successfully imported ${response.success} employees`);
        onSuccess();
      }
      
      if (response.failed > 0) {
        toast.error(`Failed to import ${response.failed} employees. See details.`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to process the CSV file");
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        setResults(null);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="lg" className="glass h-14 px-8 rounded-2xl gap-3 font-black text-xs uppercase tracking-widest hover:bg-white/10 border-white/10 transition-all hover:scale-105 active:scale-95 text-white">
          <Upload className="h-4 w-4" />
          Bulk Import
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md glass-card border-white/20 shadow-2xl backdrop-blur-xl text-white">
        <DialogHeader className="space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <FileSpreadsheet className="h-6 w-6 text-indigo-400" />
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight">Import Employees</DialogTitle>
          <DialogDescription className="text-muted-foreground/70 font-medium">
            Upload a CSV file to rapidly onboard multiple employees at once.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 pt-4">
          <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex flex-col gap-3">
            <h4 className="text-sm font-bold text-indigo-400">Step 1: Get the template</h4>
            <p className="text-xs text-muted-foreground/80 leading-relaxed">
              Download our template CSV to see exactly how your data should be structured.
            </p>
            <a
              href="/sample-employees.csv"
              download="sample-employees.csv"
              className="inline-flex w-full items-center justify-center rounded-md border border-white/10 bg-white/10 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <FileDown className="mr-2 h-4 w-4" /> Download Template
            </a>
          </div>

          <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex flex-col gap-3">
            <h4 className="text-sm font-bold text-primary">Step 2: Upload your data</h4>
            <p className="text-xs text-muted-foreground/80 leading-relaxed">
              Select your completed CSV file, then execute the import.
            </p>
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="file"
                  accept=".csv"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                  disabled={isUploading}
                />
                <Button 
                  onClick={(e) => {
                    e.preventDefault();
                    if (fileInputRef.current) fileInputRef.current.value = '';
                    fileInputRef.current?.click();
                  }}
                  disabled={isUploading}
                  type="button"
                  variant="outline"
                  className="w-full bg-white/5 hover:bg-white/10 border-white/20 text-white"
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" /> Select File
                </Button>
              </div>

              {selectedFile && (
                <div className="p-2 px-3 rounded-lg bg-black/20 flex items-center justify-between text-xs font-medium">
                  <span className="truncate max-w-[200px] text-primary">{selectedFile.name}</span>
                  <span className="text-muted-foreground">{(selectedFile.size / 1024).toFixed(1)} KB</span>
                </div>
              )}

              <Button 
                onClick={handleUpload}
                disabled={isUploading || !selectedFile}
                type="button"
                className="w-full primary-gradient font-bold shadow-lg shadow-primary/20 text-white"
              >
                {isUploading ? "Executing Import..." : <><CheckCircle2 className="mr-2 h-4 w-4" /> Execute Import</>}
              </Button>
            </div>
          </div>

          {results && (
            <div className={`p-4 rounded-xl border ${results.failed > 0 ? 'bg-destructive/10 border-destructive/20' : 'bg-emerald-500/10 border-emerald-500/20'} space-y-3`}>
              <h4 className="text-sm font-bold flex items-center gap-2">
                {results.failed > 0 ? <AlertCircle className="h-4 w-4 text-destructive" /> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                Import Results
              </h4>
              <div className="flex gap-4 text-sm font-medium">
                <span className="text-emerald-500">{results.success} Success</span>
                <span className="text-destructive">{results.failed} Failed</span>
              </div>
              
              {results.errors.length > 0 && (
                <div className="mt-3 max-h-32 overflow-y-auto text-xs space-y-1 bg-black/20 p-2 rounded-lg">
                  {results.errors.map((err, i) => (
                    <p key={i} className="text-destructive/90">{err}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        <DialogFooter className="sm:justify-end mt-4">
          <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} className="hover:bg-white/10 text-white font-semibold">
            {results ? "Close" : "Cancel"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
