import { cn } from "@/lib/utils";

export interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  data,
  centerLabel = "Jami",
  className,
}: {
  data: DonutDatum[];
  centerLabel?: string;
  className?: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-6",
        className,
      )}
    >
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="64" cy="64" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="14" />
          {total > 0 &&
            data.map((item) => {
              const length = (item.value / total) * circumference;
              const dash = `${Math.max(length - 2, 0)} ${circumference - Math.max(length - 2, 0)}`;
              const circle = (
                <circle
                  key={item.label}
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="14"
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return circle;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight text-slate-900">
            {total}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>
      <div className="min-w-[180px] flex-1 space-y-2.5">
        {data.map((item) => {
          const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.label} className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="min-w-0 flex-1 text-sm text-slate-600">
                {item.label}
              </span>
              <span className="text-sm font-semibold text-slate-900">{item.value}</span>
              <span className="w-10 shrink-0 text-right text-xs text-slate-400">
                {percent}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
