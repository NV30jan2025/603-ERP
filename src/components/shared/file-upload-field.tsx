"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Paperclip, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { uploadOperationalFile } from "@/app/actions/uploads";

export interface UploadedOperationalFile {
  bucket: string;
  path: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  signedUrl: string;
}

interface FileUploadFieldProps {
  bucket: "report-attachments" | "task-attachments" | "profile-images" | "proof-documents";
  label?: string;
  accept?: string;
  entityType?: string;
  entityId?: string;
  className?: string;
  onUploaded: (file: UploadedOperationalFile) => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

export function FileUploadField({
  bucket,
  label = "Upload file",
  accept,
  entityType,
  entityId,
  className,
  onUploaded,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [lastFileName, setLastFileName] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const base64 = arrayBufferToBase64(await file.arrayBuffer());
      const uploaded = await uploadOperationalFile({
        bucket,
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        base64,
        entityType,
        entityId,
      });

      setLastFileName(uploaded.fileName);
      onUploaded(uploaded);
      toast.success("File uploaded");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        onChange={handleFileChange}
      />
      <Button
        type="button"
        variant="outline"
        className="w-full justify-start gap-2"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        {isUploading ? <UploadCloud className="h-4 w-4 animate-pulse" /> : <Paperclip className="h-4 w-4" />}
        {isUploading ? "Uploading..." : label}
      </Button>
      {lastFileName && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Paperclip className="h-3.5 w-3.5" />
          <span className="truncate">{lastFileName}</span>
          <X className="h-3 w-3 opacity-0" />
        </div>
      )}
    </div>
  );
}

