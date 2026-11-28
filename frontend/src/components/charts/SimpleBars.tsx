import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
  color: string;
}

export function SimpleBars({
  data,
  className,
  emptyText = "Ma'lumot yo'q",
}: {
  data: BarDatum[];
  className?: string;
  emptyText?: string;
}) {
  const max = Math.max(...data.map((item) => item.value), 1);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <div className={cn("flex h-40 items-center justify-center text-sm text-slate-400", className)}>
        {emptyText}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {data.map((item) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <span className="truncate text-sm text-slate-600">{item.label}</span>
            <span className="text-sm font-semibold text-slate-900">{item.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max((item.value / max) * 100, item.value > 0 ? 4 : 0)}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
