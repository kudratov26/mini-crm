import { CheckCircle2, KanbanSquare, ShieldCheck, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";

import { Brand } from "./Brand";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Rolga asoslangan xavfsizlik",
    text: "Admin, menejer va xodim uchun aniq ruxsatlar.",
  },
  {
    icon: KanbanSquare,
    title: "Kanban va jadval ko'rinishi",
    text: "Topshiriqlarni sudrab boshqaring, holatini bir zumda o'zgartiring.",
  },
  {
    icon: TrendingUp,
    title: "Real vaqtdagi statistika",
    text: "Muddatlar, yuklama va yakunlanish foizini kuzatib boring.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-slate-950 p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="absolute inset-0 surface-grid opacity-40" />
        </div>

        <div className="relative">
          <Brand />
          <div className="mt-16 max-w-lg xl:mt-20">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-300">
              Bitta platforma — butun jamoa
            </p>
            <h1 className="mt-4 text-balance text-4xl font-semibold leading-[1.15] tracking-tight text-white xl:text-[44px]">
              Mijozlar, topshiriqlar va jamoa ishini tartibga soling.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-400">
              Webtexno Mini CRM korxona ichidagi vazifalarni yagona joyda
              boshqarish, nazorat qilish va natijalarni ko&apos;rish uchun
              yaratilgan.
            </p>
          </div>
        </div>

        <div className="relative mt-12">
          <div className="grid gap-4 sm:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
              >
                <feature.icon className="h-5 w-5 text-indigo-300" />
                <p className="mt-3 text-sm font-semibold text-white">{feature.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{feature.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Haftalik natija
                </p>
                <p className="mt-1 text-2xl font-semibold text-white">86% yakunlandi</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/20">
                <CheckCircle2 className="h-3.5 w-3.5" /> Yaxshi
              </span>
            </div>
            <div className="mt-4 flex h-16 items-end gap-2">
              {[38, 55, 42, 68, 60, 82, 74, 92, 78, 96, 88, 100].map((height, index) => (
                <div
                  key={index}
                  className="flex-1 rounded-t-sm bg-gradient-to-t from-indigo-600/50 to-indigo-400/80"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="relative mt-10 text-xs text-slate-500">
          © {new Date().getFullYear()} Webtexno X/K. Barcha huquqlar himoyalangan.
        </p>
      </aside>

      <main className="relative flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-indigo-50/70 to-transparent lg:hidden" />
        <div className="relative mx-auto w-full max-w-[420px]">
          <div className="mb-10 lg:hidden">
            <Brand variant="light" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
          </div>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm">{footer}</div>}
          <p className="mt-10 text-center text-[11px] text-slate-400 lg:hidden">
            © {new Date().getFullYear()} Webtexno X/K
          </p>
        </div>
      </main>
    </div>
  );
}
