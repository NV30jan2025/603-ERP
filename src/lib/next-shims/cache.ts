/**
 * Safe client-side shim for next/cache
 */
export function revalidatePath(path: string, type?: "page" | "layout") {
  // No-op in client-side SPA
  return;
}
