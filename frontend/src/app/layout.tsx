import type { Metadata, Viewport } from "next";

import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/lib/toast";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Webtexno Mini CRM",
    template: "%s · Webtexno Mini CRM",
  },
  description:
    "Webtexno X/K uchun mijozlar, topshiriqlar va jamoa ishini boshqarish platformasi.",
  applicationName: "Webtexno Mini CRM",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
