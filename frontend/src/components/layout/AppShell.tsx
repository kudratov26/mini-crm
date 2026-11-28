"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import type { Role, User } from "@/lib/types";
import { cn, formatLongDate } from "@/lib/utils";

import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { Brand } from "./Brand";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "manager", "employee"] },
  { href: "/clients", label: "Mijozlar", icon: Building2, roles: ["admin", "manager"] },
  { href: "/tasks", label: "Topshiriqlar", icon: ClipboardList, roles: ["admin", "manager", "employee"] },
  { href: "/users", label: "Foydalanuvchilar", icon: UsersRound, roles: ["admin"] },
];

function SidebarContent({
  user,
  pathname,
  onNavigate,
  onLogout,
  loggingOut,
  showClose,
  onClose,
}: {
  user: User;
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  showClose?: boolean;
  onClose?: () => void;
}) {
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <div className="relative flex h-full flex-col bg-slate-950 px-4 py-5">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      <div className="relative flex items-center justify-between px-1">
        <Link href="/dashboard" onClick={onNavigate} className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
          <Brand />
        </Link>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Menyuni yopish"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="relative mt-9 flex-1">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
          Asosiy
        </p>
        <div className="mt-3 space-y-1">
          {items.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-white/10 text-white shadow-inner"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-indigo-400" />
                )}
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px] transition",
                    active
                      ? "text-indigo-300"
                      : "text-slate-500 group-hover:text-slate-300",
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="relative mt-6 space-y-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <Avatar name={user.full_name} size="sm" className="ring-slate-900" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user.full_name}</p>
              <p className="truncate text-xs text-slate-400">{ROLE_LABELS[user.role]}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              aria-label="Tizimdan chiqish"
              title="Tizimdan chiqish"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
        <p className="px-2 text-[10px] font-medium tracking-wide text-slate-600">
          Webtexno Mini CRM · v1.0.0
        </p>
      </div>
    </div>
  );
}

export function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const toast = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const current =
    NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) || NAV_ITEMS[0];

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    toast.success("Tizimdan muvaffaqiyatli chiqdingiz.");
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent
          user={user}
          pathname={pathname}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setDrawerOpen(false)}
            aria-label="Menyuni yopish"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[86vw] shadow-2xl animate-slide-in-left">
            <SidebarContent
              user={user}
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
              onLogout={handleLogout}
              loggingOut={loggingOut}
              showClose
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Menyuni ochish"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 sm:text-[15px]">
                {current.label}
              </p>
              <p className="hidden text-xs text-slate-400 sm:block">
                Webtexno Mini CRM
              </p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <p className="hidden text-xs font-medium text-slate-400 md:block">
                {formatLongDate()}
              </p>
              <span className="hidden h-5 w-px bg-slate-200 md:block" />
              <RoleBadge role={user.role} className="hidden sm:inline-flex" />
              <Link href="/dashboard" aria-label="Profil">
                <Avatar name={user.full_name} size="sm" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
