import type { DashboardTasks } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export function WeeklyChart({
  data,
  className,
}: {
  data: DashboardTasks["weekly"];
  className?: string;
}) {
  const max = Math.max(
    ...data.flatMap((day) => [day.created, day.completed]),
    1,
  );

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex h-40 items-end justify-between gap-2 sm:gap-3">
        {data.map((day) => (
          <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                className="w-full max-w-[12px] rounded-t bg-indigo-500/80 transition-all"
                style={{ height: `${(day.created / max) * 100}%`, minHeight: day.created > 0 ? 4 : 0 }}
                title={`Yaratilgan: ${day.created}`}
              />
              <div
                className="w-full max-w-[12px] rounded-t bg-emerald-500/80 transition-all"
                style={{ height: `${(day.completed / max) * 100}%`, minHeight: day.completed > 0 ? 4 : 0 }}
                title={`Yakunlangan: ${day.completed}`}
              />
            </div>
            <span className="text-[10px] font-medium text-slate-400">
              {formatDate(day.date).slice(0, 5)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          Yaratilgan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Yakunlangan
        </span>
      </div>
    </div>
  );
}
