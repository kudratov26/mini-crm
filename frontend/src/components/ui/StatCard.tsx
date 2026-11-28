import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const TONES = {
  indigo: {
    icon: "bg-indigo-50 text-indigo-600",
    accent: "from-indigo-500/10",
  },
  sky: {
    icon: "bg-sky-50 text-sky-600",
    accent: "from-sky-500/10",
  },
  emerald: {
    icon: "bg-emerald-50 text-emerald-600",
    accent: "from-emerald-500/10",
  },
  amber: {
    icon: "bg-amber-50 text-amber-600",
    accent: "from-amber-500/10",
  },
  rose: {
    icon: "bg-rose-50 text-rose-600",
    accent: "from-rose-500/10",
  },
  violet: {
    icon: "bg-violet-50 text-violet-600",
    accent: "from-violet-500/10",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "indigo",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const styles = TONES[tone];
  return (
    <div
      className={cn(
        "card relative overflow-hidden p-5 transition hover:shadow-cardHover",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br to-transparent",
          styles.accent,
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            styles.icon,
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
