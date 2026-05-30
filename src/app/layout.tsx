import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import { getSession } from "@/lib/auth/session";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Workved ERP Portal",
    template: "%s | Workved ERP Portal",
  },
  icons: {
    icon: "/workved-logo.webp",
    shortcut: "/workved-logo.webp",
    apple: "/workved-logo.webp",
  },
  description:
    "Enterprise Resource Planning & CRM for Workved Spaces - manage locations, clients, employees, tasks, and reports.",
  keywords: ["ERP", "CRM", "coworking", "management", "Workved Spaces"],
  manifest: "/manifest.json",
  themeColor: "#000000",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script>{`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function(registration) {
                console.log('✅ ERP ServiceWorker registered! Scope: ', registration.scope);
              }).catch(function(err) {
                console.error('❌ ERP ServiceWorker failed: ', err);
              });
            });
          }
        `}</script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers session={session}>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
