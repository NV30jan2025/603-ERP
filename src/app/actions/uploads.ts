

import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/authorization";

const ALLOWED_BUCKETS = new Set([
  "report-attachments",
  "task-attachments",
  "profile-images",
  "proof-documents",
]);

interface UploadInput {
  bucket: string;
  fileName: string;
  contentType: string;
  base64: string;
  entityType?: string;
  entityId?: string;
}

export async function uploadOperationalFile(input: UploadInput) {
  if (!ALLOWED_BUCKETS.has(input.bucket)) {
    throw new Error("Invalid upload bucket");
  }

  const session = await requireSession();
  const supabase = createAdminClient();
  const sanitizedName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${session.user.id}/${Date.now()}-${sanitizedName}`;
  const bytes = Buffer.from(input.base64, "base64");

  const { error: uploadError } = await supabase.storage
    .from(input.bucket)
    .upload(storagePath, bytes, {
      contentType: input.contentType,
      upsert: false,
    });

  if (uploadError) {
    console.error("File upload error:", uploadError);
    throw new Error(uploadError.message);
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from(input.bucket)
    .createSignedUrl(storagePath, 60 * 60 * 24 * 7);

  if (signedError) {
    console.error("Signed URL error:", signedError);
    throw new Error(signedError.message);
  }

  const { error: fileRecordError } = await supabase.from("file_uploads").insert({
    bucket: input.bucket,
    path: storagePath,
    file_name: input.fileName,
    file_size: bytes.byteLength,
    mime_type: input.contentType,
    uploaded_by: session.user.id,
    entity_type: input.entityType ?? null,
    entity_id: input.entityId ?? null,
  });

  if (fileRecordError) {
    console.error("File upload DB record error:", fileRecordError);
    throw new Error(fileRecordError.message);
  }

  return {
    bucket: input.bucket,
    path: storagePath,
    fileName: input.fileName,
    fileSize: bytes.byteLength,
    mimeType: input.contentType,
    signedUrl: signedData.signedUrl,
  };
}

export async function getSignedOperationalFileUrl(bucket: string, path: string, expiresInSeconds = 3600) {
  if (!ALLOWED_BUCKETS.has(bucket)) {
    throw new Error("Invalid bucket");
  }

  await requireSession();
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);

  if (error) {
    console.error("Error creating signed download URL:", error);
    throw new Error(error.message);
  }

  return data.signedUrl;
}

