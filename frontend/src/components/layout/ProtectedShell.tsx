"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth";
import { PageLoader } from "@/components/ui/Loader";
import { AppShell } from "./AppShell";

export function ProtectedShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, user, pathname, router]);

  if (loading) return <PageLoader label="Hisob tekshirilmoqda..." />;
  if (!user) return <PageLoader label="Kirish sahifasiga o'tilmoqda..." />;

  return <AppShell user={user}>{children}</AppShell>;
}
