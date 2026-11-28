import { Layers3 } from "lucide-react";

import { cn } from "@/lib/utils";

export function Brand({
  variant = "dark",
  showSubtitle = true,
  className,
}: {
  variant?: "dark" | "light";
  showSubtitle?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-950/30">
        <Layers3 className="h-5 w-5 text-white" />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-[15px] font-semibold leading-tight tracking-tight",
            variant === "dark" ? "text-white" : "text-slate-900",
          )}
        >
          Webtexno
        </p>
        {showSubtitle && (
          <p
            className={cn(
              "text-[11px] font-medium uppercase tracking-[0.16em]",
              variant === "dark" ? "text-slate-400" : "text-slate-500",
            )}
          >
            Mini CRM
          </p>
        )}
      </div>
    </div>
  );
}
