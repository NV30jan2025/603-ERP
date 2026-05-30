/**
 * Safe client-side shim for next/navigation
 */
export function redirect(url: string) {
  window.location.href = url;
}

export function useRouter() {
  return {
    push: (url: string) => {
      window.location.href = url;
    },
    replace: (url: string) => {
      window.location.replace(url);
    },
    prefetch: () => {},
    back: () => {
      window.history.back();
    },
  };
}

export function usePathname() {
  return typeof window !== "undefined" ? window.location.pathname : "";
}

export function useSearchParams() {
  return typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
}
